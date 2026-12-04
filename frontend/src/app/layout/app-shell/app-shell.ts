import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NotificacoesService } from '../../core/notificacoes.service';
import { PreferenciasService } from '../../core/conta/preferencias.service';
import { TemaService } from '../../core/tema.service';

interface ItemMenu {
  rota: string;
  rotulo: string;
  icone: 'painel' | 'produtos' | 'clientes' | 'dividas' | 'vendas';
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
  host: {
    class: 'app-theme',
    '(document:click)': 'clicouFora($event)',
    '(document:keydown.escape)': 'avisosAbertos.set(false); perfilAberto.set(false)',
  },
})
export class AppShell {
  protected readonly auth = inject(AuthService);
  protected readonly tema = inject(TemaService);
  protected readonly avisos = inject(NotificacoesService);
  private readonly router = inject(Router);
  private readonly sino = viewChild.required<ElementRef<HTMLElement>>('sino');
  private readonly perfil = viewChild.required<ElementRef<HTMLElement>>('perfil');
  protected readonly avisosAbertos = signal(false);
  protected readonly perfilAberto = signal(false);

  constructor() {
    inject(PreferenciasService).recarregar();
    this.avisos.atualizar();
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.avisos.atualizar());
  }

  protected clicouFora(evento: Event): void {
    if (!this.sino().nativeElement.contains(evento.target as Node)) this.avisosAbertos.set(false);
    if (!this.perfil().nativeElement.contains(evento.target as Node)) this.perfilAberto.set(false);
  }

  protected readonly menu: ItemMenu[] = [
    { rota: '/app', rotulo: 'Dashboard', icone: 'painel', exato: true },
    { rota: '/app/produtos', rotulo: 'Produtos', icone: 'produtos', exato: false },
    { rota: '/app/clientes', rotulo: 'Clientes', icone: 'clientes', exato: false },
    { rota: '/app/dividas', rotulo: 'Dívidas', icone: 'dividas', exato: false },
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
