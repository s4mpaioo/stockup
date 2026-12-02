import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';

interface ItemMenu {
  rota: string;
  rotulo: string;
  icone: 'painel' | 'produtos' | 'vendas';
  exato: boolean;
}

/**
 * Moldura da área logada: sidebar, topo com título da página e ação principal.
 * O título vem do `data.titulo` da rota ativa.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
  host: { class: 'app-theme' },
})
export class AppShell {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly menu: ItemMenu[] = [
    { rota: '/app', rotulo: 'Painel', icone: 'painel', exato: true },
    { rota: '/app/produtos', rotulo: 'Produtos', icone: 'produtos', exato: false },
    { rota: '/app/vendas', rotulo: 'Vendas', icone: 'vendas', exato: false },
  ];

  protected readonly menuAberto = signal(false);

  protected readonly pagina = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => {
        let s = this.router.routerState.snapshot.root;
        while (s.firstChild) s = s.firstChild;
        return {
          titulo: (s.data['titulo'] as string) ?? '',
          subtitulo: (s.data['subtitulo'] as string) ?? '',
          acaoNovaVenda: s.data['acaoNovaVenda'] !== false,
        };
      }),
    ),
    { initialValue: { titulo: '', subtitulo: '', acaoNovaVenda: true } },
  );

  protected readonly iniciais = computed(() =>
    (this.auth.usuario()?.nome ?? '?')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join(''),
  );

  protected readonly tipoLoja = computed(() =>
    this.auth.tipoLoja() === 'ATACADO' ? 'Atacado' : this.auth.tipoLoja() === 'VAREJO' ? 'Varejo' : null,
  );

  protected fecharMenu(): void {
    this.menuAberto.set(false);
  }

  protected sair(): void {
    this.auth.logout().subscribe({
      complete: () => this.router.navigate(['/login']),
      error: () => this.router.navigate(['/login']),
    });
  }
}
