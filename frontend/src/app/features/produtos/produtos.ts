import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, concat, last } from 'rxjs';
import { EdicaoEstoque, EdicaoProduto, EstoqueProduto, Produto } from '../../core/api/dominio.models';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { FICHAS, MODELOS, TAMANHOS_EDICAO, padronizar } from '../../core/catalogo';
import { NotificacoesService } from '../../core/notificacoes.service';
import { num, rotuloFicha, rotuloTamanho } from '../../core/format';
import { mensagemDeErro } from '../../core/http-error';

interface LinhaTamanho {
  tamanho: string;
  quantidade: number | null;
  original: number;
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

import { CampoNumero } from '../../shared/campo-numero/campo-numero';
import { CampoMoeda } from '../../shared/campo-moeda/campo-moeda';
import { Paginacao } from '../../shared/paginacao/paginacao';
const POR_PAGINA = 10;

@Component({
  selector: 'app-produtos',
  imports: [FormsModule, RouterLink, CampoNumero, CampoMoeda, Paginacao],
  templateUrl: './produtos.html',
  styleUrl: './produtos.css',
})
export class Produtos {
  private readonly api = inject(LojaApi);
  protected readonly auth = inject(AuthService);
  private readonly avisos = inject(NotificacoesService);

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
  protected readonly pagina = signal(1);
  protected readonly filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return this.produtos().filter(
      (p) =>
        (!this.soAtencao() || p.estoqueBaixo) &&
        (!termo || [p.nome, p.marca, p.referencia, p.cor].some((c) => c.toLowerCase().includes(termo))),
    );
  });
  /** 10 por página. Se a página atual deixar de existir (filtro, exclusão), volta para a última. */
  protected readonly visiveis = computed(() => {
    const ultima = Math.max(1, Math.ceil(this.filtrados().length / POR_PAGINA));
    const pagina = Math.min(this.pagina(), ultima);
    return this.filtrados().slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);
  });

  // edição
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  protected readonly editando = signal<Produto | null>(null);
  protected readonly estoques = signal<EstoqueProduto[]>([]);
  protected readonly rascunho = signal<Rascunho | null>(null);
  protected readonly abrindo = signal(false);
  protected readonly etapa = signal<'formulario' | 'confirmar' | 'excluir'>('formulario');
  protected readonly vaiExcluir = signal(false);
  protected readonly salvando = signal(false);
  protected readonly erroEdicao = signal<string | null>(null);

  constructor() {
    // a mensagem de sucesso some sozinha depois de 5 segundos
    effect((limpar) => {
      if (!this.sucesso()) return;
      const tempo = setTimeout(() => this.sucesso.set(null), 3000);
      limpar(() => clearTimeout(tempo));
    });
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
    this.rascunho.set(null);
    this.editando.set(p);
    this.abrindo.set(true);
    if (!this.dialogo().nativeElement.open) this.dialogo().nativeElement.showModal();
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

  /** Produto que ainda não tem nenhum estoque: o primeiro é cadastrado nesta mesma tela. */
  protected semEstoque(): boolean {
    return this.estoques().length === 0;
  }

  protected pedirExclusao(p: Produto): void {
    this.sucesso.set(null);
    this.erroEdicao.set(null);
    this.etapa.set('excluir');
    this.editando.set(p);
    this.dialogo().nativeElement.showModal();
  }

  protected excluir(): void {
    const p = this.editando();
    if (!p || this.salvando()) return;
    this.salvando.set(true);
    this.erroEdicao.set(null);
    this.api.excluirProduto(p.id).subscribe({
      next: () => {
        this.salvando.set(false);
        this.sucesso.set(`${p.nome} foi excluído da lista.`);
        this.dialogo().nativeElement.close();
        this.carregar();
        this.avisos.atualizar();
      },
      error: (e) => {
        this.salvando.set(false);
        this.erroEdicao.set(mensagemDeErro(e, 'Não foi possível excluir o produto.'));
      },
    });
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
      tamanhos: this.montarGrade(e),
    };
  }

  /** Do 33 ao 44, mais qualquer outra numeração que o produto já tenha (ex.: infantil). */
  private montarGrade(e: EstoqueProduto | null): LinhaTamanho[] {
    const atuais = new Map((e?.tamanhos ?? []).map((t) => [t.tamanho, t.quantidade]));
    return [...new Set([...TAMANHOS_EDICAO, ...atuais.keys()])].sort().map((tamanho) => {
      const original = atuais.get(tamanho) ?? 0;
      return { tamanho, quantidade: original || null, original };
    });
  }

  /** Total do produto depois da edição, somando também estoques que não estão sendo editados. */
  protected totalNovo(r: Rascunho): number {
    const editado = this.estoqueEditavel();
    const outros = this.estoques()
      .filter((e) => e !== editado)
      .reduce((s, e) => s + (e.tipoEstoque === 'FICHA' ? (e.quantidadeFichas ?? 0) : (e.tamanhos ?? []).reduce((x, t) => x + t.quantidade, 0)), 0);
    if (!editado && !this.semEstoque()) return outros;
    return outros + (this.atacado() ? (r.fichas ?? 0) : r.tamanhos.reduce((s, t) => s + (t.quantidade ?? 0), 0));
  }

  private validar(r: Rascunho): string | null {
    const d = r.dados;
    if (![d.nome, d.marca, d.referencia, d.cor].every((c) => c.trim())) return 'Preencha nome, marca, referência e cor.';
    if (!inteiroValido(d.estoqueMinimo)) return 'Informe um estoque mínimo válido.';
    if (!this.estoqueEditavel() && !this.semEstoque()) return null;
    if (this.semEstoque() && this.totalNovo(r) === 0 && !r.precoCusto && !r.precoVenda) return null;
    if (!r.precoCusto || r.precoCusto <= 0 || !r.precoVenda || r.precoVenda <= r.precoCusto) {
      return 'O preço de venda deve ser maior que o preço de custo.';
    }
    const quantidades = this.atacado() ? [r.fichas] : r.tamanhos.map((t) => t.quantidade ?? 0);
    if (!quantidades.every(inteiroValido)) return 'As quantidades devem ser números inteiros, a partir de zero.';
    if (this.semEstoque() && this.totalNovo(r) === 0) return 'Informe a quantidade em estoque.';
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

    let linhas = r.tamanhos.filter((t) => (t.quantidade ?? 0) !== t.original);
    if (!linhas.length && mudouPreco) {
      linhas = r.tamanhos.filter((t) => e.tamanhos?.some((x) => x.tamanho === t.tamanho)).slice(0, 1);
    }
    // O backend esconde o produto quando o total chega a zero. Enviar as maiores
    // quantidades primeiro evita um zero passageiro no meio da gravação.
    return [...linhas]
      .sort((a, b) => (b.quantidade ?? 0) - (a.quantidade ?? 0))
      .map((t) => ({ ...base, tamanho: t.tamanho, quantidade: t.quantidade ?? 0 }));
  }

  protected salvar(): void {
    const p = this.editando();
    const r = this.rascunho();
    if (!p || !r || this.salvando()) return;
    const tipo = this.atacado() ? 'atacado' : 'varejo';
    const passos: Observable<void>[] = [
      this.api.editarProduto(p.id, { ...r.dados, referencia: padronizar(r.dados.referencia), cor: padronizar(r.dados.cor) }),
      ...this.edicoesDeEstoque(r).map((e) => this.api.editarEstoque(tipo, e)),
    ];
    if (this.semEstoque() && this.totalNovo(r) > 0) {
      const base = { produtoId: p.id, precoCusto: r.precoCusto!, precoVenda: r.precoVenda! };
      passos.push(
        this.api.cadastrarEstoque(
          tipo,
          this.atacado()
            ? { ...base, ficha: r.ficha || null, quantidadeFichas: r.fichas! }
            : { ...base, quantidadePorTamanho: r.tamanhos.filter((t) => t.quantidade).map((t) => ({ tamanho: t.tamanho, quantidade: t.quantidade! })) },
        ),
      );
    }
    this.salvando.set(true);
    this.erroEdicao.set(null);
    // um por vez: cada edição depende do total deixado pela anterior
    concat(...passos).pipe(last(null, undefined)).subscribe({
      next: () => {
        this.salvando.set(false);
        this.sucesso.set(this.vaiExcluir() ? `${p.nome} foi excluído da lista.` : `${p.nome} foi atualizado.`);
        this.dialogo().nativeElement.close();
        this.carregar();
        this.avisos.atualizar();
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
