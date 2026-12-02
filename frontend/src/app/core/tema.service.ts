import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export type Tema = 'claro' | 'escuro';
const CHAVE = 'stockup.tema';

/** Tema da área logada. A escolha fica salva neste navegador. */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly raiz = inject(DOCUMENT).documentElement;
  readonly tema = signal<Tema>(this.ler());

  constructor() {
    effect(() => this.raiz.setAttribute('data-tema', this.tema()));
  }

  alternar(): void {
    this.tema.update((t) => (t === 'claro' ? 'escuro' : 'claro'));
    try {
      localStorage.setItem(CHAVE, this.tema());
    } catch {
      /* storage bloqueado: vale só até recarregar */
    }
  }

  private ler(): Tema {
    try {
      return localStorage.getItem(CHAVE) === 'escuro' ? 'escuro' : 'claro';
    } catch {
      return 'claro';
    }
  }
}
