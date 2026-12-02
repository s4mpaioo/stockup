import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, concat, last } from 'rxjs';
import { EdicaoEstoque, EdicaoProduto, EstoqueProduto, Produto } from '../../core/api/dominio.models';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { FICHAS, MODELOS, TAMANHOS } from '../../core/catalogo';
import { num, rotuloFicha, rotuloTamanho } from '../../core/format';
import { mensagemDeErro } from '../../core/http-error';

interface LinhaTamanho {
  tamanho: string;
  quantidade: number | null;
  original: number | null;
}

interface Rascunho {
  dados: EdicaoProduto;
  precoCusto: number | null;
  precoVenda: number | null;
  ficha: string;
  fichas: number | null;
  tamanhos: LinhaTamanho[];
}

const inteiroValido = (v: number | null): v is number => v !== null && Number.isInteger(v) && v >= 0;

@Component({
  selector: 'app-produtos',
  imports: [FormsModule, RouterLink],
  templateUrl: './produtos.html',
  styleUrl: './produtos.css',
})
export class Produtos {
  private readonly api = inject(LojaApi);
  protected readonly auth = inject(AuthService);

  protected readonly modelos = MODELOS;
  protected readonly fichas = FICHAS;
  protected readonly fmt = { num, rotuloFicha, rotuloTamanho };

  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(
    inject(ActivatedRoute).snapshot.queryParamMap.has('salvo') ? 'Produto e estoque salvos.' : null,
  );
  /** O produto foi salvo, mas sem o id não dá para gravar o estoque junto. */
  protected readonly faltaEstoque = inject(ActivatedRoute).snapshot.queryParamMap.has('faltaEstoque');
  protected readonly busca = signal('');
  protected readonly soAtencao = signal(false);
  private readonly produtos = signal<Produto[]>([]);

  protected readonly atacado = computed(() => this.auth.tipoLoja() === 'ATACADO');
  protected readonly emAtencao = computed(() => this.produtos().filter((p) => p.estoqueBaixo).length);
  protected readonly visiveis = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return this.produtos().filter(
      (p) =>
        (!this.soAtencao() || p.estoqueBaixo) &&
        (!termo || [p.nome, p.marca, p.referencia, p.cor].some((c) => c.toLowerCase().includes(termo))),
    );
  });

  // edição
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  protected readonly editando = signal<Produto | null>(null);
  protected readonly estoques = signal<EstoqueProduto[]>([]);
  protected readonly rascunho = signal<Rascunho | null>(null);
  protected readonly abrindo = signal(false);
  protected readonly etapa = signal<'formulario' | 'confirmar'>('formulario');
  protected readonly vaiExcluir = signal(false);
  protected readonly salvando = signal(false);
  protected readonly erroEdicao = signal<string | null>(null);
  protected novoTamanho = '';

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId) return;
    this.carregando.set(true);
    this.erro.set(null);
    this.api.produtos(lojaId).subscribe({
      next: (p) => {
        this.produtos.set(p);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os produtos.'));
        this.carregando.set(false);
      },
    });
  }

  protected quantidade(p: Produto): string {
    const n = p.quantidadeTotal;
    const unidade = this.atacado() ? 'ficha' : 'par';
    const plural = this.atacado() ? 'fichas' : 'pares';
    return `${num(n)} ${n === 1 ? unidade : plural}`;
  }

  protected editar(p: Produto): void {
    this.sucesso.set(null);
    this.erroEdicao.set(null);
    this.etapa.set('formulario');
    this.novoTamanho = '';
    this.rascunho.set(null);
    this.editando.set(p);
    this.abrindo.set(true);
    this.dialogo().nativeElement.showModal();
    this.api.estoqueDoProduto(p.id).subscribe({
      next: (lista) => {
        if (this.editando() !== p) return;
        this.abrindo.set(false);
        this.estoques.set(lista);
        this.rascunho.set(this.criarRascunho(p));
      },
      error: (e) => {
        if (this.editando() !== p) return;
        this.abrindo.set(false);
        this.erroEdicao.set(mensagemDeErro(e, 'Não foi possível carregar o estoque deste produto.'));
      },
    });
  }

  /** Só há estoque editável quando existe exatamente um do tipo da loja. */
  protected estoqueEditavel(): EstoqueProduto | null {
    const tipo = this.atacado() ? 'FICHA' : 'PAR';
    const lista = this.estoques().filter((e) => e.tipoEstoque === tipo);
    return lista.length === 1 ? lista[0] : null;
  }

  private criarRascunho(p: Produto): Rascunho {
    const e = this.estoqueEditavel();
    return {
      dados: {
        referencia: p.referencia, nome: p.nome, marca: p.marca, modelo: p.modelo,
        cor: p.cor, estoqueMinimo: p.estoqueMinimo, descricao: p.descricao,
      },
      precoCusto: e?.precoCusto ?? null,
      precoVenda: e?.precoVenda ?? null,
      ficha: e?.ficha ?? '',
      fichas: e?.quantidadeFichas ?? 0,
      tamanhos: (e?.tamanhos ?? [])
        .map((t) => ({ tamanho: t.tamanho, quantidade: t.quantidade, original: t.quantidade }))
        .sort((a, b) => a.tamanho.localeCompare(b.tamanho)),
    };
  }

  protected tamanhosLivres(r: Rascunho): string[] {
    return TAMANHOS.filter((t) => !r.tamanhos.some((l) => l.tamanho === t));
  }

  protected adicionarTamanho(r: Rascunho): void {
    if (!this.novoTamanho) return;
    r.tamanhos.push({ tamanho: this.novoTamanho, quantidade: 1, original: null });
    r.tamanhos.sort((a, b) => a.tamanho.localeCompare(b.tamanho));
    this.novoTamanho = '';
  }

  /** Total do produto depois da edição, somando também estoques que não estão sendo editados. */
  protected totalNovo(r: Rascunho): number {
    const editado = this.estoqueEditavel();
    const outros = this.estoques()
      .filter((e) => e !== editado)
      .reduce((s, e) => s + (e.tipoEstoque === 'FICHA' ? (e.quantidadeFichas ?? 0) : (e.tamanhos ?? []).reduce((x, t) => x + t.quantidade, 0)), 0);
    if (!editado) return outros;
    return outros + (this.atacado() ? (r.fichas ?? 0) : r.tamanhos.reduce((s, t) => s + (t.quantidade ?? 0), 0));
  }

  private validar(r: Rascunho): string | null {
    const d = r.dados;
    if (![d.nome, d.marca, d.referencia, d.cor].every((c) => c.trim())) return 'Preencha nome, marca, referência e cor.';
    if (!inteiroValido(d.estoqueMinimo)) return 'Informe um estoque mínimo válido.';
    if (!this.estoqueEditavel()) return null;
    if (!r.precoCusto || r.precoCusto <= 0 || !r.precoVenda || r.precoVenda <= r.precoCusto) {
      return 'O preço de venda deve ser maior que o preço de custo.';
    }
    const quantidades = this.atacado() ? [r.fichas] : r.tamanhos.map((t) => t.quantidade);
    if (!quantidades.every(inteiroValido)) return 'As quantidades devem ser números inteiros, a partir de zero.';
    return null;
  }

  protected pedirConfirmacao(): void {
    const r = this.rascunho();
    if (!r) return;
    const problema = this.validar(r);
    this.erroEdicao.set(problema);
    if (problema) return;
    this.vaiExcluir.set(this.edicoesDeEstoque(r).length > 0 && this.totalNovo(r) === 0);
    this.etapa.set('confirmar');
  }

  private edicoesDeEstoque(r: Rascunho): EdicaoEstoque[] {
    const p = this.editando();
    const e = this.estoqueEditavel();
    if (!p || !e) return [];
    const base = { produtoId: p.id, precoCusto: r.precoCusto!, precoVenda: r.precoVenda! };
    const mudouPreco = r.precoCusto !== e.precoCusto || r.precoVenda !== e.precoVenda;

    if (this.atacado()) {
      const mudou = mudouPreco || r.fichas !== e.quantidadeFichas || (r.ficha || null) !== e.ficha;
      return mudou ? [{ ...base, ficha: r.ficha || null, quantidadeFichas: r.fichas! }] : [];
    }

    let linhas = r.tamanhos.filter((t) => t.quantidade !== t.original);
    if (!linhas.length && mudouPreco) linhas = r.tamanhos.slice(0, 1);
    // O backend esconde o produto quando o total chega a zero. Enviar as maiores
    // quantidades primeiro evita um zero passageiro no meio da gravação.
    return [...linhas]
      .sort((a, b) => b.quantidade! - a.quantidade!)
      .map((t) => ({ ...base, tamanho: t.tamanho, quantidade: t.quantidade! }));
  }

  protected salvar(): void {
    const p = this.editando();
    const r = this.rascunho();
    if (!p || !r || this.salvando()) return;
    const tipo = this.atacado() ? 'atacado' : 'varejo';
    const passos: Observable<void>[] = [
      this.api.editarProduto(p.id, r.dados),
      ...this.edicoesDeEstoque(r).map((e) => this.api.editarEstoque(tipo, e)),
    ];
    this.salvando.set(true);
    this.erroEdicao.set(null);
    // um por vez: cada edição depende do total deixado pela anterior
    concat(...passos).pipe(last(null, undefined)).subscribe({
      next: () => {
        this.salvando.set(false);
        this.sucesso.set(this.vaiExcluir() ? `${p.nome} foi excluído da lista.` : `${p.nome} foi atualizado.`);
        this.dialogo().nativeElement.close();
        this.carregar();
      },
      error: (e) => {
        this.salvando.set(false);
        this.etapa.set('formulario');
        this.erroEdicao.set(
          `${mensagemDeErro(e, 'Não foi possível salvar.')} Parte da alteração pode ter sido salva: feche e abra o produto para conferir.`,
        );
        this.carregar();
      },
    });
  }

  protected fechar(): void {
    if (!this.salvando()) this.dialogo().nativeElement.close();
  }

  protected aoCancelar(evento: Event): void {
    if (this.salvando()) evento.preventDefault();
  }

  protected aoFechar(): void {
    this.editando.set(null);
    this.rascunho.set(null);
    this.estoques.set([]);
  }
}
