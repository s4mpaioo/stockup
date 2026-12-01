import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';

export interface AuthHero {
  titulo: string;
  subtitulo: string;
}

/**
 * Moldura comum às telas de autenticação: fundo, card de vidro, logo e rodapé.
 * Por ser um único layout, o card fica sempre no mesmo lugar ao trocar de tela.
 * A frase de destaque opcional vem do `data.hero` da rota filha.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
})
export class AuthLayout {
  private readonly router = inject(Router);

  protected readonly ano = new Date().getFullYear();

  /** Dados da rota ativa: frase de destaque e variante de layout. */
  private readonly rota = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => {
        let s = this.router.routerState.snapshot.root;
        while (s.firstChild) s = s.firstChild;
        return {
          hero: (s.data['hero'] as AuthHero | undefined) ?? null,
          variante: (s.data['variante'] as string | undefined) ?? 'padrao',
        };
      }),
    ),
    { initialValue: { hero: null, variante: 'padrao' } },
  );
  protected readonly hero = computed(() => this.rota().hero);
  protected readonly variante = computed(() => this.rota().variante);
}
