import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Divida, Parcela, Venda } from '../../core/api/dominio.models';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { FORMAS, STATUS_VENDA, brl, brlCurto, data, dataCurta, dataHora, dataLonga, num, porcento } from '../../core/format';
import { mensagemDeErro } from '../../core/http-error';
import { BarrasHorizontais, ItemBarra } from '../../shared/charts/barras-horizontais';
import { GraficoBarras, PontoBarra } from '../../shared/charts/grafico-barras';

type Periodo = '7' | '30' | '90' | 'mes';

interface Kpi {
  rotulo: string;
  valor: string;
  variacao: number | null; // fração: 0.12 = +12%
  ajuda: string;
}

const DIA = 86_400_000;
const inicioDoDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const chaveDia = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, GraficoBarras, BarrasHorizontais],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly api = inject(LojaApi);
  protected readonly auth = inject(AuthService);

  protected readonly fmt = { brl, brlCurto, num, dataCurta, dataHora, porcento };
  protected readonly formas = FORMAS;
  protected readonly statusVenda = STATUS_VENDA;

  protected readonly periodos: { id: Periodo; rotulo: string }[] = [
    { id: '7', rotulo: '7 dias' },
    { id: '30', rotulo: '30 dias' },
    { id: 'mes', rotulo: 'Este mês' },
    { id: '90', rotulo: '90 dias' },
  ];
  protected readonly periodo = signal<Periodo>('30');

  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly erroCrediario = signal(false);
  private readonly vendas = signal<Venda[]>([]);
  private readonly dividas = signal<Divida[]>([]);

  protected readonly semLoja = computed(() => !this.auth.lojaId());

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    const lojaId = this.auth.lojaId();
    if (!lojaId) {
      this.carregando.set(false);
      return;
    }
    this.carregando.set(true);
    this.erro.set(null);
    forkJoin({
      vendas: this.api.vendas(lojaId),
      // o crediário não pode derrubar o painel inteiro se falhar
      dividas: this.api.dividas(lojaId).pipe(
        catchError(() => {
          this.erroCrediario.set(true);
          return of([] as Divida[]);
        }),
      ),
    }).subscribe({
      next: ({ vendas, dividas }) => {
        this.vendas.set(vendas);
        this.dividas.set(dividas);
        this.carregando.set(false);
      },
      error: (e) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar as vendas da loja.'));
        this.carregando.set(false);
      },
    });
  }

  /** Intervalo atual e o intervalo anterior de mesmo tamanho (para comparar). */
  private readonly intervalo = computed(() => {
    const hoje = inicioDoDia(new Date());
    const fim = new Date(hoje.getTime() + DIA); // exclusivo
    const p = this.periodo();
    const inicio = p === 'mes' ? new Date(hoje.getFullYear(), hoje.getMonth(), 1) : new Date(hoje.getTime() - (Number(p) - 1) * DIA);
    const dias = Math.round((fim.getTime() - inicio.getTime()) / DIA);
    const inicioAnterior = p === 'mes' ? new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1) : new Date(inicio.getTime() - dias * DIA);
    const fimAnterior = p === 'mes' ? new Date(hoje.getFullYear(), hoje.getMonth() - 1, Math.min(hoje.getDate(), 28) + 1) : inicio;
    return { inicio, fim, dias, inicioAnterior, fimAnterior };
  });

  /** Só vendas concluídas entram em faturamento e lucro. */
  private readonly concluidas = computed(() =>
    this.vendas()
      .filter((v) => v.status === 'CONCLUIDA')
      .map((v) => ({ ...v, quando: data(v.dataVenda) })),
  );

  private readonly noPeriodo = computed(() => {
    const { inicio, fim } = this.intervalo();
    return this.concluidas().filter((v) => v.quando >= inicio && v.quando < fim);
  });

  private readonly noAnterior = computed(() => {
    const { inicioAnterior, fimAnterior } = this.intervalo();
    return this.concluidas().filter((v) => v.quando >= inicioAnterior && v.quando < fimAnterior);
  });

  protected readonly kpis = computed<Kpi[]>(() => {
    const soma = (l: Venda[], k: 'valorTotal' | 'lucro') => l.reduce((s, v) => s + (v[k] ?? 0), 0);
    const atual = this.noPeriodo();
    const ant = this.noAnterior();
    const fat = soma(atual, 'valorTotal');
    const fatAnt = soma(ant, 'valorTotal');
    const luc = soma(atual, 'lucro');
    const lucAnt = soma(ant, 'lucro');
    const ticket = atual.length ? fat / atual.length : 0;
    const ticketAnt = ant.length ? fatAnt / ant.length : 0;
    const varia = (a: number, b: number) => (b > 0 ? (a - b) / b : null);
    const margem = fat > 0 ? luc / fat : 0;
    return [
      { rotulo: 'Faturamento', valor: brl(fat), variacao: varia(fat, fatAnt), ajuda: 'Soma das vendas concluídas, já com desconto.' },
      { rotulo: 'Lucro', valor: brl(luc), variacao: varia(luc, lucAnt), ajuda: `Margem de ${porcento(margem)} sobre o faturamento.` },
      { rotulo: 'Vendas', valor: num(atual.length), variacao: varia(atual.length, ant.length), ajuda: 'Quantidade de vendas concluídas.' },
      { rotulo: 'Ticket médio', valor: brl(ticket), variacao: varia(ticket, ticketAnt), ajuda: 'Faturamento dividido pelo número de vendas.' },
    ];
  });

  protected readonly serieDiaria = computed<PontoBarra[]>(() => {
    const { inicio, dias } = this.intervalo();
    const porDia = new Map<string, { valor: number; qtd: number }>();
    for (const v of this.noPeriodo()) {
      const k = chaveDia(v.quando);
      const atual = porDia.get(k) ?? { valor: 0, qtd: 0 };
      porDia.set(k, { valor: atual.valor + v.valorTotal, qtd: atual.qtd + 1 });
    }
    return Array.from({ length: dias }, (_, i) => {
      const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
      const r = porDia.get(chaveDia(d)) ?? { valor: 0, qtd: 0 };
      return {
        rotulo: dataCurta(d),
        rotuloLongo: dataLonga(d),
        valor: r.valor,
        detalhe: r.qtd === 1 ? '1 venda' : `${r.qtd} vendas`,
      };
    });
  });

  protected readonly porForma = computed<ItemBarra[]>(() => {
    const mapa = new Map<string, { valor: number; qtd: number }>();
    for (const v of this.noPeriodo()) {
      const a = mapa.get(v.formaPagamento) ?? { valor: 0, qtd: 0 };
      mapa.set(v.formaPagamento, { valor: a.valor + v.valorTotal, qtd: a.qtd + 1 });
    }
    return [...mapa.entries()].map(([forma, r]) => ({
      rotulo: FORMAS[forma as keyof typeof FORMAS] ?? forma,
      valor: r.valor,
      detalhe: r.qtd === 1 ? '1 venda' : `${r.qtd} vendas`,
    }));
  });

  protected readonly crediario = computed(() => {
    const hoje = inicioDoDia(new Date());
    const abertas: (Parcela & { cliente: string; total: number; venc: Date; atrasada: boolean })[] = [];
    for (const d of this.dividas()) {
      for (const p of d.parcelas ?? []) {
        if (p.statusParcela === 'PAGA') continue;
        const venc = data(p.dataVencimento);
        abertas.push({ ...p, cliente: d.clienteNome, total: d.quantidadeParcelas, venc, atrasada: p.statusParcela === 'ATRASADA' || venc < hoje });
      }
    }
    const atrasadas = abertas.filter((p) => p.atrasada);
    return {
      aReceber: abertas.reduce((s, p) => s + p.valor, 0),
      atrasado: atrasadas.reduce((s, p) => s + p.valor, 0),
      qtdAtrasadas: atrasadas.length,
      lista: [...abertas].sort((a, b) => Number(b.atrasada) - Number(a.atrasada) || a.venc.getTime() - b.venc.getTime()).slice(0, 5),
    };
  });

  protected readonly ultimas = computed(() =>
    [...this.vendas()]
      .map((v) => ({ ...v, quando: data(v.dataVenda) }))
      .sort((a, b) => b.quando.getTime() - a.quando.getTime())
      .slice(0, 6),
  );

  protected readonly temVendas = computed(() => this.vendas().length > 0);

  protected readonly rotuloComparacao = computed(() =>
    this.periodo() === 'mes' ? 'vs. mesmo período do mês passado' : `vs. ${this.intervalo().dias} dias anteriores`,
  );
}
