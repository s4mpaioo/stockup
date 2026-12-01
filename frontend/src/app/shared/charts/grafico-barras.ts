import { Component, ElementRef, OnDestroy, afterNextRender, computed, inject, input, signal } from '@angular/core';

export interface PontoBarra {
  /** Rótulo curto do eixo X (ex.: "28/11"). */
  rotulo: string;
  /** Rótulo completo no tooltip (ex.: "28 de nov. de 2026"). */
  rotuloLongo: string;
  valor: number;
  /** Linha extra no tooltip (ex.: "3 vendas"). */
  detalhe?: string;
}

const ALTURA = 240;
const M = { topo: 12, dir: 8, base: 28, esq: 64 };

/** Escala "bonita" para o eixo Y: 0, 500, 1000… */
function ticks(max: number, n = 4): number[] {
  if (max <= 0) return [0, 1];
  const bruto = max / n;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((p) => p >= bruto) ?? 10 * mag;
  const topo = Math.ceil(max / passo) * passo;
  return Array.from({ length: Math.round(topo / passo) + 1 }, (_, i) => i * passo);
}

/**
 * Gráfico de barras de uma série (magnitude ao longo do tempo).
 * - Uma cor só (azul da marca, validada ≥ 3:1 sobre o branco).
 * - Barras finas, topo arredondado de 4px apoiado na base, 2px de espaço.
 * - Tooltip no hover e no foco do teclado; alternativa em tabela.
 */
@Component({
  selector: 'app-grafico-barras',
  templateUrl: './grafico-barras.html',
  styleUrl: './grafico-barras.css',
})
export class GraficoBarras implements OnDestroy {
  readonly pontos = input.required<PontoBarra[]>();
  readonly formatar = input<(v: number) => string>((v) => String(v));
  readonly formatarEixo = input<((v: number) => string) | null>(null);
  readonly descricao = input('Gráfico de barras');

  private readonly el = inject(ElementRef<HTMLElement>);
  private observer?: ResizeObserver;

  protected readonly largura = signal(640);
  protected readonly altura = ALTURA;
  protected readonly m = M;
  protected readonly ativo = signal<number | null>(null);
  protected readonly verTabela = signal(false);

  protected readonly escala = computed(() => {
    const max = Math.max(0, ...this.pontos().map((p) => p.valor));
    const t = ticks(max);
    return { ticks: t, topo: t[t.length - 1] || 1 };
  });

  protected readonly barras = computed(() => {
    const pts = this.pontos();
    const areaL = Math.max(40, this.largura() - M.esq - M.dir);
    const areaA = ALTURA - M.topo - M.base;
    const passo = areaL / Math.max(1, pts.length);
    const gap = Math.max(2, Math.min(8, passo * 0.28));
    const larg = Math.max(2, Math.min(28, passo - gap));
    const raio = Math.min(4, larg / 2);
    const { topo } = this.escala();
    const cadaN = Math.ceil(pts.length / Math.max(2, Math.floor(areaL / 64)));

    return pts.map((p, i) => {
      const h = p.valor > 0 ? Math.max(2, (p.valor / topo) * areaA) : 0;
      const x = M.esq + i * passo + (passo - larg) / 2;
      const y = M.topo + areaA - h;
      const r = Math.min(raio, h);
      // topo arredondado, base reta (apoiada na linha de base)
      const d =
        h === 0
          ? ''
          : `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + larg - r}Q${x + larg},${y} ${x + larg},${y + r}V${y + h}Z`;
      return {
        ...p,
        d,
        x,
        larg,
        hitX: M.esq + i * passo,
        hitL: passo,
        cx: x + larg / 2,
        topoY: y,
        // o último dia sempre aparece; o rótulo regular perto dele some para não colidir
        mostrarRotulo: i === pts.length - 1 || (i % cadaN === 0 && pts.length - 1 - i >= Math.ceil(cadaN * 0.75)),
      };
    });
  });

  protected yDe(v: number): number {
    const areaA = ALTURA - M.topo - M.base;
    return M.topo + areaA - (v / this.escala().topo) * areaA;
  }

  protected eixo(v: number): string {
    return (this.formatarEixo() ?? this.formatar())(v);
  }

  protected readonly tooltip = computed(() => {
    const i = this.ativo();
    if (i === null) return null;
    const b = this.barras()[i];
    if (!b) return null;
    const esquerda = Math.min(Math.max(b.cx, 90), this.largura() - 90);
    return { ...b, esquerda, topo: Math.max(0, b.topoY - 12) };
  });

  protected readonly resumo = computed(() => {
    const pts = this.pontos();
    const total = pts.reduce((s, p) => s + p.valor, 0);
    const pico = pts.reduce((a, p) => (p.valor > a.valor ? p : a), pts[0] ?? { valor: 0, rotuloLongo: '' });
    return `${this.descricao()}. Total ${this.formatar()(total)}. Maior valor ${this.formatar()(pico.valor)} em ${pico.rotuloLongo}.`;
  });

  constructor() {
    afterNextRender(() => {
      const alvo = this.el.nativeElement.querySelector('.plot') as HTMLElement;
      this.largura.set(alvo.clientWidth || 640);
      this.observer = new ResizeObserver(([e]) => this.largura.set(Math.round(e.contentRect.width)));
      this.observer.observe(alvo);
    });
  }

  protected teclado(evento: KeyboardEvent): void {
    const n = this.pontos().length;
    if (!n) return;
    const atual = this.ativo() ?? -1;
    if (evento.key === 'ArrowRight') this.ativo.set(Math.min(n - 1, atual + 1));
    else if (evento.key === 'ArrowLeft') this.ativo.set(Math.max(0, atual <= 0 ? 0 : atual - 1));
    else if (evento.key === 'Home') this.ativo.set(0);
    else if (evento.key === 'End') this.ativo.set(n - 1);
    else if (evento.key === 'Escape') this.ativo.set(null);
    else return;
    evento.preventDefault();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
