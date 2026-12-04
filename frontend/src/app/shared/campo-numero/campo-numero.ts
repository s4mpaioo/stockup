import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Campo de número com setas próprias para aumentar e diminuir.
 * As setas do navegador ficam escondidas: no tema escuro elas ficavam pretas.
 */
@Component({
  selector: 'app-campo-numero',
  template: `
    <input class="input" type="number" inputmode="numeric" [id]="campoId()" [min]="min()" [attr.max]="max()" [step]="passo()"
      [placeholder]="placeholder()" [value]="valor() ?? ''" [disabled]="desabilitado()" (input)="digitar($event)" (blur)="aoSair()" />
    <span class="setas">
      <button type="button" tabindex="-1" [disabled]="desabilitado() || (max() !== null && (valor() ?? 0) >= max()!)" (click)="somar(1)" aria-hidden="true">
        <svg width="10" height="6" viewBox="0 0 10 6"><path d="M1 5l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      <button type="button" tabindex="-1" [disabled]="desabilitado() || (valor() ?? 0) <= min()" (click)="somar(-1)" aria-hidden="true">
        <svg width="10" height="6" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </span>
  `,
  styles: `
    :host { position: relative; display: block; }
    .input { padding-right: 30px; appearance: textfield; }
    .setas { position: absolute; top: 1px; right: 1px; bottom: 1px; display: flex; flex-direction: column; width: 24px; border-left: 1px solid var(--app-line); }
    button { display: grid; place-items: center; flex: 1; padding: 0; border: 0; background: transparent; color: var(--app-muted); cursor: pointer; }
    button:first-child { border-top-right-radius: 7px; }
    button:last-child { border-bottom-right-radius: 7px; border-top: 1px solid var(--app-line); }
    button:hover:not(:disabled) { background: var(--app-primary-soft); color: var(--app-primary); }
    button:disabled { opacity: 0.35; cursor: default; }
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CampoNumero), multi: true }],
})
export class CampoNumero implements ControlValueAccessor {
  readonly campoId = input<string | null>(null);
  readonly min = input(0);
  readonly max = input<number | null>(null);
  readonly passo = input(1);
  readonly placeholder = input('');

  protected readonly valor = signal<number | null>(null);
  protected readonly desabilitado = signal(false);
  private aoMudar: (v: number | null) => void = () => {};
  private aoTocar: () => void = () => {};

  writeValue(v: number | null): void {
    this.valor.set(v ?? null);
  }
  registerOnChange(fn: (v: number | null) => void): void {
    this.aoMudar = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.aoTocar = fn;
  }
  setDisabledState(d: boolean): void {
    this.desabilitado.set(d);
  }

  protected digitar(evento: Event): void {
    const texto = (evento.target as HTMLInputElement).value;
    const v = texto === '' ? null : Number(texto);
    this.valor.set(v);
    this.aoMudar(v);
  }

  protected somar(direcao: number): void {
    let v = (this.valor() ?? 0) + direcao * this.passo();
    v = Math.max(this.min(), v);
    const max = this.max();
    if (max !== null) v = Math.min(max, v);
    this.valor.set(v);
    this.aoMudar(v);
    this.aoTocar();
  }

  protected aoSair(): void {
    this.aoTocar();
  }
}
