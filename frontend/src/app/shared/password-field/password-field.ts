import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let proximoId = 0;

/**
 * Campo de senha com label flutuante e botão de mostrar/ocultar.
 * Implementa ControlValueAccessor para funcionar com `formControlName`
 * exatamente como um <input> comum.
 */
@Component({
  selector: 'app-password-field',
  templateUrl: './password-field.html',
  styleUrl: './password-field.css',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PasswordField), multi: true }],
  host: { '[class.field--invalid]': 'invalido()', class: 'field' },
})
export class PasswordField implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly autocomplete = input<'current-password' | 'new-password'>('current-password');
  readonly invalido = input(false);
  readonly descricao = input<string | null>(null);

  protected readonly id = `senha-${++proximoId}`;
  protected readonly visivel = signal(false);
  protected readonly valor = signal('');
  protected readonly desabilitado = signal(false);

  private onChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(v: string | null): void {
    this.valor.set(v ?? '');
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.desabilitado.set(d);
  }

  protected aoDigitar(evento: Event): void {
    const v = (evento.target as HTMLInputElement).value;
    this.valor.set(v);
    this.onChange(v);
  }

  protected alternar(): void {
    this.visivel.update((v) => !v);
  }
}
