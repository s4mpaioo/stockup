import { ApplicationRef, DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export type Tema = 'claro' | 'escuro';
const CHAVE = 'stockup.tema';

@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly documento = inject(DOCUMENT);
  private readonly raiz = this.documento.documentElement;
  private readonly app = inject(ApplicationRef);
  readonly tema = signal<Tema>(this.ler());

  constructor() {
    effect(() => this.raiz.setAttribute('data-tema', this.tema()));
  }

  alternar(origem?: EventTarget | null): void {
    const trocar = () => {
      this.tema.update((t) => (t === 'claro' ? 'escuro' : 'claro'));
      this.raiz.setAttribute('data-tema', this.tema());
      this.app.tick();
      try {
        localStorage.setItem(CHAVE, this.tema());
      } catch {
      }
    };

    const semAnimacao = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!this.documento.startViewTransition || semAnimacao) {
      trocar();
      return;
    }

    const alvo = origem instanceof Element ? (origem.closest('label, button') ?? origem) : null;
    const caixa = alvo?.getBoundingClientRect();
    const x = caixa ? caixa.left + caixa.width / 2 : innerWidth / 2;
    const y = caixa ? caixa.top + caixa.height / 2 : 0;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    this.raiz.style.setProperty('--tema-x', `${x}px`);
    this.raiz.style.setProperty('--tema-y', `${y}px`);
    this.raiz.style.setProperty('--tema-r', `${raio}px`);
    this.raiz.classList.add('troca-tema');
    const transicao = this.documento.startViewTransition(trocar);
    transicao.finished.finally(() => this.raiz.classList.remove('troca-tema'));
  }

  private ler(): Tema {
    try {
      return localStorage.getItem(CHAVE) === 'escuro' ? 'escuro' : 'claro';
    } catch {
      return 'claro';
    }
  }
}
