import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { NovoEstoqueAtacado, NovoEstoqueVarejo } from '../../../core/api/dominio.models';
import { LojaApi } from '../../../core/api/loja-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { FICHAS, MODELOS, TAMANHOS, paresDaFicha } from '../../../core/catalogo';
import { brl, num, porcento, rotuloFicha, rotuloTamanho } from '../../../core/format';
import { mensagemDeErro } from '../../../core/http-error';

/**
 * Cadastro de produto com o primeiro estoque. A parte do estoque muda com o tipo da loja.
 * Com `?produto=id`, os dados já existem e só o estoque é cadastrado.
 */
@Component({
  selector: 'app-produto-novo',
  imports: [FormsModule, RouterLink],
  templateUrl: './produto-novo.html',
  styleUrl: './produto-novo.css',
})
export class ProdutoNovo {
  private readonly api = inject(LojaApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly modelos = MODELOS;
  protected readonly fichas = FICHAS;
  protected readonly tamanhos = TAMANHOS;
  protected readonly fmt = { brl, num, porcento, rotuloFicha, rotuloTamanho };
  protected readonly atacado = computed(() => this.auth.tipoLoja() === 'ATACADO');

  protected readonly carregando = signal(false);
  protected readonly bloqueado = signal(false);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  /** Preenchido quando o produto já está salvo e falta só o estoque. */
  protected readonly produtoId = signal<number | null>(null);

  protected dados = { nome: '', marca: '', referencia: '', cor: '', modelo: '', descricao: '' };
  protected precoCusto: number | null = null;
  protected precoVenda: number | null = null;
  protected ficha = '';
  protected quantidadeFichas: number | null = null;
  protected readonly grade: Record<string, number | null> = {};

  constructor() {
    const parametro = inject(ActivatedRoute).snapshot.queryParamMap.get('produto');
    if (parametro !== null) this.abrirExistente(Number(parametro));
  }

  private abrirExistente(id: number): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId) return;
    this.carregando.set(true);
    forkJoin([this.api.produtos(lojaId), this.api.estoqueDoProduto(id)]).subscribe({
      next: ([produtos, estoques]) => {
        this.carregando.set(false);
        const p = produtos.find((x) => x.id === id);
        if (!p) {
          this.bloquear('Produto não encontrado.');
        } else if (estoques.length) {
          this.bloquear('Este produto já tem estoque cadastrado. Altere a quantidade pelo lápis, na lista de produtos.');
        } else {
          this.dados = { nome: p.nome, marca: p.marca, referencia: p.referencia, cor: p.cor, modelo: p.modelo, descricao: p.descricao ?? '' };
          this.produtoId.set(id);
        }
      },
      error: (e) => {
        this.carregando.set(false);
        this.bloquear(mensagemDeErro(e, 'Não foi possível carregar o produto.'));
      },
    });
  }

  private bloquear(mensagem: string): void {
    this.bloqueado.set(true);
    this.erro.set(mensagem);
  }

  protected linhas(): { tamanho: string; quantidade: number }[] {
    return TAMANHOS.map((tamanho) => ({ tamanho, quantidade: this.grade[tamanho] ?? 0 })).filter((l) => l.quantidade > 0);
  }

  protected totalPares(): number {
    return this.linhas().reduce((s, l) => s + l.quantidade, 0);
  }

  /** Valores por par e lucro. No atacado, o preço digitado é o da ficha inteira. */
  protected calculo() {
    const custo = this.precoCusto;
    const venda = this.precoVenda;
    if (!custo || !venda || custo <= 0 || venda <= custo) return null;
    const pares = this.atacado() && this.ficha ? paresDaFicha(this.ficha) : 1;
    const quantidade = this.atacado() ? (this.quantidadeFichas ?? 0) : this.totalPares();
    const lucro = venda - custo;
    return {
      custoPar: custo / pares,
      vendaPar: venda / pares,
      lucroPar: lucro / pares,
      lucroFicha: lucro,
      margem: lucro / custo,
      investido: custo * quantidade,
      lucroTotal: lucro * quantidade,
    };
  }

  private validar(): string | null {
    const d = this.dados;
    if (![d.nome, d.marca, d.referencia, d.cor].every((c) => c.trim()) || !d.modelo) {
      return 'Preencha nome, marca, referência, cor e modelo.';
    }
    if (!this.precoCusto || this.precoCusto <= 0 || !this.precoVenda || this.precoVenda <= this.precoCusto) {
      return 'O preço de venda deve ser maior que o valor pago.';
    }
    if (this.atacado()) {
      const q = this.quantidadeFichas;
      return q !== null && Number.isInteger(q) && q > 0 ? null : 'Informe pelo menos uma ficha, em número inteiro.';
    }
    const invalida = Object.values(this.grade).some((q) => q !== null && (!Number.isInteger(q) || q < 0));
    if (invalida) return 'As quantidades devem ser números inteiros, a partir de zero.';
    return this.linhas().length ? null : 'Informe a quantidade de pelo menos um número.';
  }

  protected salvar(): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId || this.salvando()) return;
    const problema = this.validar();
    this.erro.set(problema);
    if (problema) return;

    this.salvando.set(true);
    const id = this.produtoId();
    if (id !== null) {
      this.salvarEstoque(id);
      return;
    }
    const d = this.dados;
    this.api
      .cadastrarProduto({
        nome: d.nome.trim(),
        marca: d.marca.trim(),
        referencia: d.referencia.trim(),
        cor: d.cor.trim(),
        modelo: d.modelo,
        descricao: d.descricao.trim() || null,
        estoqueMinimo: 0,
        lojaId,
      })
      .subscribe({
        next: (produto) => {
          if (!produto?.id) {
            this.router.navigate(['/app/produtos'], { queryParams: { faltaEstoque: 1 } });
            return;
          }
          this.produtoId.set(produto.id);
          this.salvarEstoque(produto.id);
        },
        error: (e) => {
          this.salvando.set(false);
          this.erro.set(mensagemDeErro(e, 'Não foi possível cadastrar o produto.'));
        },
      });
  }

  private salvarEstoque(produtoId: number): void {
    const base = { produtoId, precoCusto: this.precoCusto!, precoVenda: this.precoVenda! };
    const estoque: NovoEstoqueVarejo | NovoEstoqueAtacado = this.atacado()
      ? { ...base, ficha: this.ficha || null, quantidadeFichas: this.quantidadeFichas! }
      : { ...base, quantidadePorTamanho: this.linhas() };
    this.api.cadastrarEstoque(this.atacado() ? 'atacado' : 'varejo', estoque).subscribe({
      next: () => this.router.navigate(['/app/produtos'], { queryParams: { salvo: 1 } }),
      error: (e) => {
        this.salvando.set(false);
        this.erro.set(`O produto está salvo, mas o estoque não foi: ${mensagemDeErro(e, 'tente de novo.')}`);
      },
    });
  }
}
