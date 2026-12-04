import { Component, computed, input, model } from '@angular/core';

/** Paginação com setas e números. Com muitas páginas, mostra "…" no meio. */
@Component({
  selector: 'app-paginacao',
  template: `
    @if (totalPaginas() > 1) {
      <nav class="paginacao" [attr.aria-label]="'Páginas de ' + rotulo()">
        <span class="resumo">{{ inicio() }}–{{ fim() }} de {{ total() }} {{ rotulo() }}</span>
        <div class="botoes">
          <button type="button" class="seta" [disabled]="pagina() === 1" (click)="ir(pagina() - 1)" aria-label="Página anterior">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
          @for (n of numeros(); track $index) {
            @if (n === null) {
              <span class="reticencias" aria-hidden="true">…</span>
            } @else {
              <button type="button" class="numero" [class.atual]="n === pagina()" [attr.aria-current]="n === pagina() ? 'page' : null"
                [attr.aria-label]="'Página ' + n" (click)="ir(n)">{{ n }}</button>
            }
          }
          <button type="button" class="seta" [disabled]="pagina() === totalPaginas()" (click)="ir(pagina() + 1)" aria-label="Próxima página">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
        </div>
      </nav>
    }
  `,
  styles: `
    .paginacao { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; padding: 12px 16px; border-top: 1px solid var(--app-line); }
    .resumo { font-size: 13px; color: var(--app-muted); }
    .botoes { display: flex; align-items: center; gap: 4px; }
    button { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; border: 1px solid transparent; border-radius: 8px; background: none; color: var(--app-ink); font: 600 13.5px var(--su-font); font-variant-numeric: tabular-nums; cursor: pointer; transition: background-color 0.15s, border-color 0.15s; }
    button:hover:not(:disabled):not(.atual) { background: var(--app-hover); border-color: var(--app-line-strong); }
    .seta { border-color: var(--app-line-strong); color: var(--app-muted); }
    .seta:disabled { opacity: 0.4; cursor: default; }
    .atual { background: var(--app-realce); border-color: var(--app-realce); color: var(--app-realce-ink); cursor: default; }
    .reticencias { min-width: 22px; text-align: center; color: var(--app-muted); }
  `,
})
export class Paginacao {
  readonly total = input.required<number>();
  readonly porPagina = input(10);
  readonly rotulo = input('itens');
  readonly pagina = model(1);

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.porPagina())));
  protected readonly inicio = computed(() => (this.pagina() - 1) * this.porPagina() + 1);
  protected readonly fim = computed(() => Math.min(this.total(), this.pagina() * this.porPagina()));

  /** 1 … 4 5 6 … 12: sempre a primeira, a última e as vizinhas da atual. */
  protected readonly numeros = computed(() => {
    const total = this.totalPaginas();
    const atual = this.pagina();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const lista: (number | null)[] = [1];
    const de = Math.max(2, Math.min(atual - 1, total - 4));
    const ate = Math.min(total - 1, Math.max(atual + 1, 5));
    if (de > 2) lista.push(null);
    for (let n = de; n <= ate; n++) lista.push(n);
    if (ate < total - 1) lista.push(null);
    lista.push(total);
    return lista;
  });

  protected ir(n: number): void {
    this.pagina.set(Math.min(Math.max(1, n), this.totalPaginas()));
  }
}
