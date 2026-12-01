import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { Cliente, EstoqueProduto, FormaPagamento, NovaVenda, Periodicidade, Produto } from '../../../core/api/dominio.models';
import { LojaApi } from '../../../core/api/loja-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { FORMAS, PERIODICIDADES, brl, rotuloFicha, rotuloTamanho } from '../../../core/format';
import { mensagemDeErro } from '../../../core/http-error';

interface ItemCarrinho {
  chave: string;
  estoqueTamanhoId?: number;
  estoqueProdutoId?: number;
  produto: string;
  detalhe: string;
  variante: string;
  preco: number;
  qtd: number;
  max: number;
}

/** Formas que geram crediário no backend (deveCriarDivida). */
const A_PRAZO: FormaPagamento[] = ['CREDITO_PARCELADO', 'BOLETO'];

@Component({
  selector: 'app-venda-nova',
  imports: [FormsModule, RouterLink],
  templateUrl: './venda-nova.html',
  styleUrl: './venda-nova.css',
})
export class VendaNova {
  private readonly api = inject(LojaApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly fmt = { brl, rotuloTamanho, rotuloFicha };
  protected readonly listaFormas = Object.entries(FORMAS) as [FormaPagamento, string][];
  protected readonly listaPeriodicidades = Object.entries(PERIODICIDADES) as [Periodicidade, string][];
  protected readonly opcoesParcelas = Array.from({ length: 12 }, (_, i) => i + 1);

  private readonly lojaId = this.auth.lojaId();
  /** O tipo da loja decide o tipo de item: varejo vende pares, atacado vende fichas. */
  protected readonly atacado = this.auth.tipoLoja() === 'ATACADO';

  // ---------- Cliente ----------
  protected readonly clientes = signal<Cliente[]>([]);
  protected readonly clienteId = signal<number | null>(null);

  // ---------- Busca de produtos ----------
  protected readonly termo = signal('');
  private readonly termo$ = new Subject<string>();
  protected readonly buscando = signal(false);
  protected readonly resultados = signal<Produto[] | null>(null);
  protected readonly erroBusca = signal<string | null>(null);

  protected readonly produto = signal<Produto | null>(null);
  protected readonly estoques = signal<EstoqueProduto[] | null>(null);
  protected readonly carregandoEstoque = signal(false);
  protected readonly qtdFichas = signal<Record<number, number>>({});

  // ---------- Carrinho e pagamento ----------
  protected readonly carrinho = signal<ItemCarrinho[]>([]);
  protected readonly forma = signal<FormaPagamento>('PIX');
  protected readonly parcelas = signal(2);
  protected readonly periodicidade = signal<Periodicidade>('MENSAL');
  protected readonly desconto = signal<number | null>(null);

  protected readonly enviando = signal(false);
  protected readonly tentouEnviar = signal(false);
  protected readonly erro = signal<string | null>(null);

  constructor() {
    if (this.lojaId) {
      this.api.clientes(this.lojaId).subscribe({ next: (c) => this.clientes.set(c.sort((a, b) => a.nome.localeCompare(b.nome))) });
    }

    this.termo$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap((t) => {
          this.erroBusca.set(null);
          this.buscando.set(t.length >= 2);
          if (t.length < 2) this.resultados.set(null);
        }),
        switchMap((t) =>
          t.length < 2
            ? of(null)
            : this.api.buscarProdutos(t).pipe(
                catchError((e) => {
                  this.erroBusca.set(mensagemDeErro(e, 'Não foi possível buscar produtos.'));
                  return of([] as Produto[]);
                }),
              ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((r) => {
        this.buscando.set(false);
        if (r) this.resultados.set(r);
      });
  }

  protected aoBuscar(valor: string): void {
    this.termo.set(valor);
    this.termo$.next(valor.trim());
  }

  protected escolherProduto(p: Produto): void {
    this.produto.set(p);
    this.estoques.set(null);
    this.carregandoEstoque.set(true);
    this.api.estoqueDoProduto(p.id).subscribe({
      next: (lista) => {
        const tipo = this.atacado ? 'FICHA' : 'PAR';
        this.estoques.set(lista.filter((e) => e.tipoEstoque === tipo));
        this.carregandoEstoque.set(false);
      },
      error: () => {
        this.estoques.set([]);
        this.carregandoEstoque.set(false);
      },
    });
  }

  protected voltarParaResultados(): void {
    this.produto.set(null);
    this.estoques.set(null);
  }

  /** Quanto ainda pode ser adicionado (estoque menos o que já está no carrinho). */
  protected restante(chave: string, disponivel: number): number {
    const noCarrinho = this.carrinho().find((i) => i.chave === chave)?.qtd ?? 0;
    return disponivel - noCarrinho;
  }

  /**
   * Venda varejo precisa do id de cada tamanho (estoqueTamanhoId), que o backend
   * ainda não envia em EstoqueTamanhoResponseDTO. Sem ele, a grade só informa o estoque.
   */
  protected semIdDeTamanho(e: EstoqueProduto): boolean {
    return !this.atacado && (e.tamanhos ?? []).some((t) => t.id == null);
  }

  protected adicionarPar(e: EstoqueProduto, t: { id?: number; tamanho: string; quantidade: number }): void {
    if (t.id == null) return;
    const chave = `par-${t.id}`;
    if (this.restante(chave, t.quantidade) <= 0) return;
    this.somar(chave, 1, () => ({
      chave,
      estoqueTamanhoId: t.id,
      produto: e.nomeProduto,
      detalhe: `Ref. ${e.referencia} · ${e.cor}`,
      variante: `Tam. ${rotuloTamanho(t.tamanho)}`,
      preco: e.precoVenda,
      qtd: 0,
      max: t.quantidade,
    }));
  }

  protected adicionarFicha(e: EstoqueProduto): void {
    const chave = `ficha-${e.estoqueProdutoId}`;
    const disponivel = e.quantidadeFichas ?? 0;
    const qtd = Math.min(this.qtdFichas()[e.estoqueProdutoId] ?? 1, this.restante(chave, disponivel));
    if (qtd <= 0) return;
    this.somar(chave, qtd, () => ({
      chave,
      estoqueProdutoId: e.estoqueProdutoId,
      produto: e.nomeProduto,
      detalhe: `Ref. ${e.referencia} · ${e.cor}`,
      variante: rotuloFicha(e.ficha),
      preco: e.precoVenda,
      qtd: 0,
      max: disponivel,
    }));
    this.qtdFichas.update((m) => ({ ...m, [e.estoqueProdutoId]: 1 }));
  }

  protected definirQtdFicha(id: number, v: number): void {
    this.qtdFichas.update((m) => ({ ...m, [id]: Math.max(1, Math.floor(v || 1)) }));
  }

  private somar(chave: string, qtd: number, novo: () => ItemCarrinho): void {
    this.carrinho.update((itens) => {
      const existe = itens.find((i) => i.chave === chave);
      if (existe) return itens.map((i) => (i.chave === chave ? { ...i, qtd: Math.min(i.max, i.qtd + qtd) } : i));
      return [...itens, { ...novo(), qtd }];
    });
  }

  protected alterarQtd(chave: string, delta: number): void {
    this.carrinho.update((itens) =>
      itens.map((i) => (i.chave === chave ? { ...i, qtd: Math.min(i.max, i.qtd + delta) } : i)).filter((i) => i.qtd > 0),
    );
  }

  protected remover(chave: string): void {
    this.carrinho.update((itens) => itens.filter((i) => i.chave !== chave));
  }

  // ---------- Regras e totais ----------
  protected readonly aPrazo = computed(() => A_PRAZO.includes(this.forma()));
  protected readonly clienteObrigatorio = computed(() => this.atacado || this.aPrazo());
  protected readonly subtotal = computed(() => this.carrinho().reduce((s, i) => s + i.preco * i.qtd, 0));
  protected readonly qtdItens = computed(() => this.carrinho().reduce((s, i) => s + i.qtd, 0));
  protected readonly descontoValor = computed(() => Math.max(0, this.desconto() ?? 0));
  protected readonly total = computed(() => Math.max(0, this.subtotal() - this.descontoValor()));
  protected readonly valorParcela = computed(() => (this.aPrazo() ? this.total() / Math.max(1, this.parcelas()) : this.total()));

  /** Mesmas validações do VendaServiceImpl, para o erro aparecer antes de enviar. */
  protected readonly problemas = computed(() => {
    const p: string[] = [];
    if (!this.lojaId) p.push('Nenhuma loja configurada.');
    if (!this.carrinho().length) p.push('Adicione pelo menos um item.');
    if (this.clienteObrigatorio() && !this.clienteId())
      p.push(this.atacado ? 'Selecione o cliente (obrigatório no atacado).' : 'Selecione o cliente (obrigatório em vendas a prazo).');
    if (this.descontoValor() > this.subtotal()) p.push('O desconto não pode ser maior que o valor da venda.');
    return p;
  });

  protected finalizar(): void {
    this.tentouEnviar.set(true);
    if (this.problemas().length || !this.lojaId) return;

    const forma = this.forma();
    const venda: NovaVenda = {
      lojaId: this.lojaId,
      clienteId: this.clienteId(),
      formaPagamento: forma,
      quantidadeParcelas: this.aPrazo() ? this.parcelas() : 1,
      periodicidade: this.aPrazo() ? this.periodicidade() : null,
      desconto: Math.round(this.descontoValor() * 100) / 100,
      itensVarejo: this.atacado ? null : this.carrinho().map((i) => ({ estoqueTamanhoId: i.estoqueTamanhoId!, quantidadePares: i.qtd })),
      itensAtacado: this.atacado ? this.carrinho().map((i) => ({ estoqueProdutoId: i.estoqueProdutoId!, quantidadeFichas: i.qtd })) : null,
    };

    this.erro.set(null);
    this.enviando.set(true);
    this.api.criarVenda(venda).subscribe({
      next: () => this.router.navigate(['/app/vendas'], { queryParams: { nova: 1 } }),
      error: (e) => {
        this.enviando.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível registrar a venda. Confira o estoque dos itens e tente novamente.'));
      },
    });
  }
}
