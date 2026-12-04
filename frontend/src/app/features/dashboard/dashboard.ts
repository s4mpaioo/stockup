import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Divida, Venda } from '../../core/api/dominio.models';
import { LojaApi } from '../../core/api/loja-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { TemaService } from '../../core/tema.service';
import { brl, brlCurto, data, dataCurta, dataLonga, num, porcento } from '../../core/format';
import { mensagemDeErro } from '../../core/http-error';
import { BarrasHorizontais, ItemBarra } from '../../shared/charts/barras-horizontais';
import { GraficoLinhas, PontoLinha } from '../../shared/charts/grafico-linhas';

type Periodo = '7' | '30' | '90' | 'mes';

interface Kpi {
  rotulo: string;
  valor: string;
  icone: 'faturamento' | 'lucro' | 'dividas' | 'ticket';
  variacao?: number | null; // fração: 0.12 = +12%; ausente = não compara
  alerta?: boolean;
  ajuda: string;
}

const DIA = 86_400_000;
const inicioDoDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, GraficoLinhas, BarrasHorizontais],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly api = inject(LojaApi);
  protected readonly auth = inject(AuthService);

  protected readonly tema = inject(TemaService);

  protected readonly fmt = { brl, brlCurto, num, porcento };

  protected readonly periodos: { id: Periodo; rotulo: string }[] = [
    { id: '7', rotulo: '7 dias' },
    { id: '30', rotulo: '30 dias' },
    { id: 'mes', rotulo: 'Este mês' },
    { id: '90', rotulo: '90 dias' },
  ];
  protected readonly periodo = signal<Periodo>('30');

  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly erroDividas = signal(false);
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
    this.erroDividas.set(false);
    forkJoin({
      vendas: this.api.vendas(lojaId),
      // as dívidas não podem derrubar o dashboard inteiro se falhar
      dividas: this.api.dividas(lojaId).pipe(
        catchError(() => {
          this.erroDividas.set(true);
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
    const cred = this.dividasAbertas();
    const margem = fat > 0 ? luc / fat : 0;
    return [
      { rotulo: 'Faturamento', icone: 'faturamento', valor: brl(fat), variacao: varia(fat, fatAnt), ajuda: `${num(atual.length)} ${atual.length === 1 ? 'venda concluída' : 'vendas concluídas'} no período.` },
      { rotulo: 'Lucro', icone: 'lucro', valor: brl(luc), variacao: varia(luc, lucAnt), ajuda: `Margem de ${porcento(margem)} sobre o faturamento.` },
      {
        rotulo: 'Dívidas a receber',
        icone: 'dividas',
        valor: this.erroDividas() ? '—' : brl(cred.total),
        alerta: cred.atrasado > 0,
        ajuda: this.erroDividas() ? 'Não foi possível carregar.' : cred.atrasado > 0 ? `${brl(cred.atrasado)} em atraso.` : 'Nenhuma parcela em atraso.',
      },
      { rotulo: 'Ticket médio', icone: 'ticket', valor: brl(ticket), variacao: varia(ticket, ticketAnt), ajuda: 'Valor médio de cada venda.' },
    ];
  });

  /** Faturamento e lucro por dia; em 90 dias, por semana, para a linha não ficar poluída. */
  protected readonly evolucao = computed<PontoLinha[]>(() => {
    const { inicio, dias } = this.intervalo();
    const passo = this.periodo() === '90' ? 7 : 1;
    const pontos = Array.from({ length: Math.ceil(dias / passo) }, (_, i): PontoLinha => {
      const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i * passo);
      return { rotulo: dataCurta(d), rotuloLongo: (passo === 7 ? 'Semana de ' : '') + dataLonga(d), valores: [0, 0] };
    });
    for (const v of this.noPeriodo()) {
      const dia = Math.round((inicioDoDia(v.quando).getTime() - inicio.getTime()) / DIA);
      const ponto = pontos[Math.floor(dia / passo)];
      if (!ponto) continue;
      ponto.valores[0] += v.valorTotal;
      ponto.valores[1] += v.lucro ?? 0;
    }
    return pontos;
  });

  /** Ranking vem do backend e acompanha o período escolhido. */
  protected readonly maisVendidos = signal<ItemBarra[]>([]);
  protected readonly qtd = (v: number) => `${num(v)} ${v === 1 ? this.unidade[0] : this.unidade[1]}`;
  private readonly unidade = this.auth.tipoLoja() === 'ATACADO' ? ['ficha', 'fichas'] : ['par', 'pares'];
  protected readonly erroRanking = signal(false);
  private readonly buscaRanking = effect((limpar) => {
    const lojaId = this.auth.lojaId();
    const { inicio, fim } = this.intervalo();
    if (!lojaId) return;
    const dia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const pedido = this.api.produtosMaisVendidos(lojaId, dia(inicio), dia(new Date(fim.getTime() - DIA))).subscribe({
      next: (lista) => {
        this.erroRanking.set(false);
        this.maisVendidos.set(
          lista.map((p) => ({
            rotulo: `${p.nome} · ${p.cor}`,
            valor: p.quantidade,
            detalhe: `${brl(p.valorTotal)} em vendas`,
          })),
        );
      },
      error: () => this.erroRanking.set(true),
    });
    limpar(() => pedido.unsubscribe());
  });


  /** Parcelas ainda não pagas, de todas as datas. */
  protected readonly dividasAbertas = computed(() => {
    const hoje = inicioDoDia(new Date());
    const abertas = this.dividas().filter((d) => !d.cancelada).flatMap((d) => d.parcelas ?? []).filter((p) => p.statusParcela !== 'PAGA');
    const atrasadas = abertas.filter((p) => p.statusParcela === 'ATRASADA' || data(p.dataVencimento) < hoje);
    const soma = (l: typeof abertas) => l.reduce((t, p) => t + p.valor, 0);
    const total = soma(abertas);
    const atrasado = soma(atrasadas);
    return { total, atrasado, emDia: total - atrasado, fracaoAtrasada: total > 0 ? atrasado / total : 0 };
  });

  /** Tamanho da fatia da rosca, com um respiro entre as duas. */
  protected fatia(fracao: number): number {
    return fracao >= 1 ? 100 : Math.max(0.5, fracao * 100 - 1);
  }

  protected readonly temVendas = computed(() => this.vendas().length > 0);

  protected readonly rotuloComparacao = computed(() =>
    this.periodo() === 'mes' ? 'vs. mesmo período do mês passado' : `vs. ${this.intervalo().dias} dias anteriores`,
  );
}
