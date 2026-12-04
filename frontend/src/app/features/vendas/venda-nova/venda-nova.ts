import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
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
  custo: number;
  qtd: number;
  max: number;
}

const semAcento = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Formas que geram crediário no backend (deveCriarDivida). */
const A_PRAZO: FormaPagamento[] = ['CREDITO_PARCELADO', 'BOLETO'];

import { CampoMoeda } from '../../../shared/campo-moeda/campo-moeda';
@Component({
  selector: 'app-venda-nova',
  imports: [FormsModule, RouterLink, CampoMoeda],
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
  protected readonly listaAberta = signal(false);
  protected readonly buscando = signal(false);
  private readonly produtos = signal<Produto[] | null>(null);
  /** Todos os produtos com estoque; digitar filtra por nome, marca, referência ou cor. */
  protected readonly resultados = computed(() => {
    const palavras = semAcento(this.termo()).split(/\s+/).filter(Boolean);
    return (this.produtos() ?? []).filter((p) => {
      const texto = semAcento(`${p.nome} ${p.marca} ${p.referencia} ${p.cor}`);
      return p.quantidadeTotal > 0 && palavras.every((t) => texto.includes(t));
    });
  });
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

  }

  /** Clicar no campo abre a lista e busca os produtos atuais da loja. */
  protected abrirLista(): void {
    if (this.listaAberta() || !this.lojaId) return;
    this.listaAberta.set(true);
    this.erroBusca.set(null);
    this.buscando.set(true);
    this.api.produtos(this.lojaId).subscribe({
      next: (lista) => {
        this.produtos.set(lista.sort((a, b) => a.nome.localeCompare(b.nome)));
        this.buscando.set(false);
      },
      error: (e) => {
        this.erroBusca.set(mensagemDeErro(e, 'Não foi possível buscar produtos.'));
        this.buscando.set(false);
        this.listaAberta.set(false);
      },
    });
  }

  protected escolherProduto(p: Produto): void {
    this.listaAberta.set(false);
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
    this.abrirLista();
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
      custo: e.precoCusto,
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
      custo: e.precoCusto,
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
  /** Quanto a loja perde na venda; zero quando não há prejuízo. Só avisa, não bloqueia. */
  protected readonly prejuizo = computed(() => {
    const custo = this.carrinho().reduce((s, i) => s + i.custo * i.qtd, 0);
    if (this.descontoValor() > this.subtotal()) return 0;
    return Math.max(0, Math.round((custo - this.total()) * 100) / 100);
  });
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
