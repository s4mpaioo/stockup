import { Component, computed, input } from '@angular/core';

export interface ItemBarra {
  rotulo: string;
  valor: number;
  detalhe?: string;
}

/**
 * Comparação de magnitude entre categorias (uma série, uma cor).
 * Feito em HTML: o valor fica escrito ao lado de cada barra (rótulo direto),
 * então a leitura nunca depende só da cor e funciona com leitor de tela.
 */
@Component({
  selector: 'app-barras-horizontais',
  template: `
    <ul class="lista" [attr.aria-label]="descricao()">
      @for (i of itens(); track i.rotulo) {
        <li class="linha" [title]="i.rotulo + ': ' + formatar()(i.valor)">
          <div class="topo">
            <span class="rotulo">{{ i.rotulo }}</span>
            <span class="valor">{{ formatar()(i.valor) }} @if (mostrarPorcentagem()) {<span class="pct">{{ i.pct }}</span>}</span>
          </div>
          <div class="trilho" aria-hidden="true">
            <div class="barra" [style.width.%]="i.largura"></div>
          </div>
          @if (i.detalhe) {
            <span class="detalhe">{{ i.detalhe }}</span>
          }
        </li>
      } @empty {
        <li class="vazio">{{ vazio() }}</li>
      }
    </ul>
  `,
  styles: `
    .lista { display: flex; flex-direction: column; gap: 14px; margin: 0; padding: 0; list-style: none; }
    .topo { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 6px; font-size: 13.5px; }
    .rotulo { font-weight: 600; }
    .valor { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .pct { margin-left: 4px; font-weight: 500; color: var(--app-muted); }
    .trilho { height: 8px; border-radius: 999px; background: var(--app-trilho); overflow: hidden; }
    .barra { height: 100%; min-width: 4px; border-radius: 999px; background: var(--app-primary); }
    .detalhe { display: block; margin-top: 4px; font-size: 12px; color: var(--app-muted); }
    .vazio { color: var(--app-muted); font-size: 14px; }
  `,
})
export class BarrasHorizontais {
  readonly dados = input.required<ItemBarra[]>();
  readonly formatar = input<(v: number) => string>((v) => String(v));
  readonly descricao = input('Comparação');
  readonly mostrarPorcentagem = input(true);
  readonly vazio = input('Sem dados no período.');

  protected readonly itens = computed(() => {
    const d = [...this.dados()].filter((i) => i.valor > 0).sort((a, b) => b.valor - a.valor);
    const max = Math.max(1, ...d.map((i) => i.valor));
    const total = d.reduce((s, i) => s + i.valor, 0) || 1;
    const pct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 0 });
    return d.map((i) => ({ ...i, largura: (i.valor / max) * 100, pct: pct.format(i.valor / total) }));
  });
}
