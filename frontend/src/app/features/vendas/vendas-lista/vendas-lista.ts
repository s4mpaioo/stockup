import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormaPagamento, StatusVenda, Venda } from '../../../core/api/dominio.models';
import { LojaApi } from '../../../core/api/loja-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { FORMAS, STATUS_VENDA, brl, data, dataHora, num } from '../../../core/format';
import { mensagemDeErro } from '../../../core/http-error';

type Ordem = 'data-desc' | 'data-asc' | 'total-desc' | 'total-asc';
const POR_PAGINA = 15;

@Component({
  selector: 'app-vendas-lista',
  imports: [FormsModule, RouterLink],
  templateUrl: './vendas-lista.html',
  styleUrl: './vendas-lista.css',
})
export class VendasLista {
  private readonly api = inject(LojaApi);
  private readonly auth = inject(AuthService);

  protected readonly fmt = { brl, num, dataHora };
  protected readonly formas = FORMAS;
  protected readonly statusVenda = STATUS_VENDA;
  protected readonly listaFormas = Object.entries(FORMAS) as [FormaPagamento, string][];
  protected readonly listaStatus = Object.entries(STATUS_VENDA).map(([k, v]) => [k, v.rotulo]) as [StatusVenda, string][];

  /** Aviso vindo da tela de nova venda. */
  protected readonly vendaCriada = signal(inject(ActivatedRoute).snapshot.queryParamMap.has('nova'));

  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  private readonly vendas = signal<(Venda & { quando: Date })[]>([]);

  // filtros
  protected readonly busca = signal('');
  protected readonly status = signal<StatusVenda | ''>('');
  protected readonly forma = signal<FormaPagamento | ''>('');
  protected readonly de = signal('');
  protected readonly ate = signal('');
  protected readonly ordem = signal<Ordem>('data-desc');
  protected readonly pagina = signal(1);

  constructor() {
    if (this.vendaCriada()) {
      // tira o ?nova=1 do endereço, para a mensagem não voltar ao recarregar
      inject(Router).navigate([], { queryParams: {}, replaceUrl: true });
      const tempo = setTimeout(() => this.vendaCriada.set(false), 4000);
      inject(DestroyRef).onDestroy(() => clearTimeout(tempo));
    }
    this.carregar();
  }

  protected carregar(): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId) {
      this.erro.set('Nenhuma loja configurada.');
      this.carregando.set(false);
      return;
    }
    this.carregando.set(true);
    this.erro.set(null);
    this.api.vendas(lojaId).subscribe({
      next: (v) => {
        this.vendas.set(v.map((x) => ({ ...x, quando: data(x.dataVenda) })));
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar as vendas.'));
        this.carregando.set(false);
      },
    });
  }

  protected readonly filtradas = computed(() => {
    const termo = this.busca().trim().toLowerCase().replace(/^#/, '');
    const st = this.status();
    const fp = this.forma();
    const de = this.de() ? new Date(this.de() + 'T00:00:00') : null;
    const ate = this.ate() ? new Date(this.ate() + 'T23:59:59') : null;
    const lista = this.vendas().filter(
      (v) =>
        (!termo || String(v.id) === termo || (v.clienteNome ?? 'consumidor final').toLowerCase().includes(termo)) &&
        (!st || v.status === st) &&
        (!fp || v.formaPagamento === fp) &&
        (!de || v.quando >= de) &&
        (!ate || v.quando <= ate),
    );
    const [campo, dir] = this.ordem().split('-') as ['data' | 'total', 'asc' | 'desc'];
    const s = dir === 'asc' ? 1 : -1;
    return lista.sort((a, b) => s * (campo === 'data' ? a.quando.getTime() - b.quando.getTime() : a.valorTotal - b.valorTotal));
  });

  protected readonly totais = computed(() => {
    const concl = this.filtradas().filter((v) => v.status === 'CONCLUIDA');
    return {
      qtd: this.filtradas().length,
      total: concl.reduce((s, v) => s + v.valorTotal, 0),
      lucro: concl.reduce((s, v) => s + (v.lucro ?? 0), 0),
    };
  });

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / POR_PAGINA)));
  protected readonly visiveis = computed(() => {
    const p = Math.min(this.pagina(), this.totalPaginas());
    return this.filtradas().slice((p - 1) * POR_PAGINA, p * POR_PAGINA);
  });

  protected readonly temFiltro = computed(() => !!(this.busca() || this.status() || this.forma() || this.de() || this.ate()));

  /** Atualiza um filtro e volta para a primeira página. */
  protected filtrar<T>(sinal: { set: (v: T) => void }, valor: T): void {
    sinal.set(valor);
    this.pagina.set(1);
  }

  protected limpar(): void {
    this.busca.set('');
    this.status.set('');
    this.forma.set('');
    this.de.set('');
    this.ate.set('');
    this.pagina.set(1);
  }

  protected ordenar(campo: 'data' | 'total'): void {
    const atual = this.ordem();
    this.ordem.set(atual === `${campo}-desc` ? `${campo}-asc` : `${campo}-desc`);
  }

  protected ariaSort(campo: 'data' | 'total'): 'ascending' | 'descending' | 'none' {
    const o = this.ordem();
    return o === `${campo}-asc` ? 'ascending' : o === `${campo}-desc` ? 'descending' : 'none';
  }
}
