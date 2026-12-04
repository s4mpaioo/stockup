import { Component, ElementRef, OnDestroy, afterNextRender, computed, inject, input, signal } from '@angular/core';

export interface PontoLinha {
  rotulo: string;
  rotuloLongo: string;
  valores: number[];
}

const ALTURA = 300;
const M = { topo: 16, dir: 14, base: 30, esq: 84 };

/** Escala com números redondos que sempre inclui o zero. */
function escalaRedonda(min: number, max: number): number[] {
  const faixa = max - min || 1;
  const bruto = faixa / 4;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((p) => p >= bruto)!;
  const de = Math.floor(min / passo);
  const ate = Math.max(de + 1, Math.ceil(max / passo));
  return Array.from({ length: ate - de + 1 }, (_, i) => (de + i) * passo);
}

/** Séries na mesma unidade ao longo do tempo. A cor da série vem de --serie-1, --serie-2. */
@Component({
  selector: 'app-grafico-linhas',
  templateUrl: './grafico-linhas.html',
  styleUrl: './grafico-linhas.css',
})
export class GraficoLinhas implements OnDestroy {
  readonly pontos = input.required<PontoLinha[]>();
  readonly series = input.required<string[]>();
  readonly formatar = input<(v: number) => string>((v) => String(v));
  readonly formatarEixo = input<(v: number) => string>((v) => String(v));
  readonly descricao = input('Gráfico de linhas');

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: ResizeObserver;
  protected readonly largura = signal(640);
  protected readonly altura = ALTURA;
  protected readonly m = M;
  protected readonly ativo = signal<number | null>(null);
  protected readonly verTabela = signal(false);

  protected readonly ticks = computed(() => {
    const v = this.pontos().flatMap((p) => p.valores);
    return escalaRedonda(Math.min(0, ...v), Math.max(0, ...v));
  });

  protected x(i: number): number {
    const n = this.pontos().length;
    const area = Math.max(40, this.largura() - M.esq - M.dir);
    return M.esq + (n > 1 ? (i / (n - 1)) * area : area / 2);
  }

  protected y(v: number): number {
    const t = this.ticks();
    const min = t[0];
    const max = t[t.length - 1];
    return M.topo + (1 - (v - min) / (max - min)) * (ALTURA - M.topo - M.base);
  }

  protected readonly linhas = computed(() =>
    this.series().map((_, s) => this.pontos().map((p, i) => `${this.x(i).toFixed(1)},${this.y(p.valores[s]).toFixed(1)}`).join(' ')),
  );

  protected readonly area = computed(() => {
    const n = this.pontos().length;
    return n ? `${this.x(0)},${this.y(0)} ${this.linhas()[0]} ${this.x(n - 1)},${this.y(0)}` : '';
  });

  protected mostrarRotulo(i: number): boolean {
    const n = this.pontos().length;
    const cada = Math.ceil(n / Math.max(2, Math.floor((this.largura() - M.esq) / 76)));
    return i === n - 1 || (i % cada === 0 && n - 1 - i >= cada * 0.8);
  }

  protected readonly tooltip = computed(() => {
    const i = this.ativo();
    const p = i === null ? undefined : this.pontos()[i];
    if (i === null || !p) return null;
    return { ...p, x: this.x(i), esquerda: Math.min(Math.max(this.x(i), 100), this.largura() - 100) };
  });

  protected readonly resumo = computed(
    () =>
      `${this.descricao()}. ` +
      this.series()
        .map((nome, s) => `${nome}: ${this.formatar()(this.pontos().reduce((t, p) => t + p.valores[s], 0))}`)
        .join('. '),
  );

  constructor() {
    afterNextRender(() => {
      const alvo = this.el.nativeElement.querySelector('.plot') as HTMLElement;
      this.largura.set(alvo.clientWidth || 640);
      this.observer = new ResizeObserver(([e]) => {
        if (e.contentRect.width) this.largura.set(Math.round(e.contentRect.width));
      });
      this.observer.observe(alvo);
    });
  }

  protected apontar(evento: PointerEvent): void {
    const n = this.pontos().length;
    const caixa = (evento.currentTarget as Element).getBoundingClientRect();
    const area = this.largura() - M.esq - M.dir;
    const i = Math.round(((evento.clientX - caixa.left - M.esq) / area) * (n - 1));
    this.ativo.set(Math.min(n - 1, Math.max(0, i)));
  }

  protected teclado(evento: KeyboardEvent): void {
    const fim = this.pontos().length - 1;
    const atual = this.ativo();
    if (evento.key === 'ArrowRight') this.ativo.set(Math.min(fim, (atual ?? -1) + 1));
    else if (evento.key === 'ArrowLeft') this.ativo.set(Math.max(0, (atual ?? fim + 1) - 1));
    else if (evento.key === 'Escape') this.ativo.set(null);
    else return;
    evento.preventDefault();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
