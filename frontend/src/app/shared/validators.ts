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

/**
 * DDD + número, com ou sem parênteses, espaços e hífen. Antes de enviar, o site
 * converte para "(62) 98564-3715", que é o formato que o backend valida.
 */
export const TELEFONE = /^\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}$/;

/** "62985643715" → "(62) 98564-3715"; "6232211234" → "(62) 3221-1234". */
export function formatarTelefone(valor: string | null): string {
  const d = (valor ?? '').replace(/\D/g, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return valor ?? '';
}
