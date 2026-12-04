import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "25" → 25; "25,5" → 25.5; "1.250,90" → 1250.9; "R$ 25" → 25. */
export function lerValor(texto: string): number | null {
  let t = texto.replace(/[^\d,.]/g, '');
  if (!t) return null;
  const ultimo = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'));
  // separador com 1 ou 2 dígitos depois dele = centavos; senão é separador de milhar
  if (ultimo >= 0 && t.length - ultimo - 1 <= 2) {
    t = t.slice(0, ultimo).replace(/[,.]/g, '') + '.' + t.slice(ultimo + 1);
  } else {
    t = t.replace(/[,.]/g, '');
  }
  const v = Math.round(Number(t) * 100) / 100;
  return Number.isFinite(v) ? v : null;
}

/** Campo de valor em reais: ao sair do campo, 25 vira "R$ 25,00". */
@Component({
  selector: 'app-campo-moeda',
  template: `<input class="input" type="text" inputmode="decimal" autocomplete="off" [id]="campoId()" [placeholder]="placeholder()"
    [value]="texto()" [disabled]="desabilitado()" (input)="digitar($event)" (focus)="entrar($event)" (blur)="sair($event)" />`,
  styles: `:host { display: block; }`,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CampoMoeda), multi: true }],
})
export class CampoMoeda implements ControlValueAccessor {
  readonly campoId = input<string | null>(null);
  readonly placeholder = input('R$ 0,00');

  protected readonly texto = signal('');
  protected readonly desabilitado = signal(false);
  private valor: number | null = null;
  private aoMudar: (v: number | null) => void = () => {};
  private aoTocar: () => void = () => {};

  writeValue(v: number | null): void {
    this.valor = v ?? null;
    this.texto.set(this.valor === null ? '' : moeda.format(this.valor));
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
    const t = (evento.target as HTMLInputElement).value;
    this.texto.set(t);
    this.valor = lerValor(t);
    this.aoMudar(this.valor);
  }

  /** Ao entrar, mostra só o número, para editar sem brigar com o "R$". */
  protected entrar(evento: FocusEvent): void {
    // troca o texto na hora: esperar a tela atualizar misturaria com o que a pessoa já começou a digitar
    const campo = evento.target as HTMLInputElement;
    campo.value = this.valor === null ? '' : decimal.format(this.valor);
    this.texto.set(campo.value);
    campo.select();
  }

  protected sair(evento: FocusEvent): void {
    const campo = evento.target as HTMLInputElement;
    campo.value = this.valor === null ? '' : moeda.format(this.valor);
    this.texto.set(campo.value);
    this.aoTocar();
  }
}
