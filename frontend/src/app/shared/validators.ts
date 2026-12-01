import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Regras iguais às dos DTOs do backend, para o erro aparecer antes do envio. */
export const SENHA_MIN = 8;
export const CODIGO_TAMANHO = 6;

/** Valida no grupo que `campo` e `confirmacao` têm o mesmo valor. */
export function senhasIguais(campo: string, confirmacao: string): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null => {
    const a = grupo.get(campo)?.value;
    const b = grupo.get(confirmacao)?.value;
    return a && b && a !== b ? { senhasDiferentes: true } : null;
  };
}

/** Mantém só dígitos e corta no tamanho do código. */
export function normalizarCodigo(valor: string): string {
  return valor.replace(/\D/g, '').slice(0, CODIGO_TAMANHO);
}
