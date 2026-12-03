import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { destacarErros } from '../../../shared/destacar-erros';

export interface AuthHero {
  titulo: string;
  subtitulo: string;
}

/** Pontos e linhas do globo, medidos na imagem de fundo: [x, y, raio]. */
const PONTOS: [number, number, number][] = [
  [408, 122, 14], [653, 210, 16], [737, 162, 9], [527, 352, 10], [781, 424, 10], [684, 475, 10], [12, 478, 20],
  [26, 562, 10], [516, 607, 16], [297, 720, 10], [382, 767, 10], [419, 843, 10], [45, 846, 16], [229, 894, 10],
  [463, 964, 10], [557, 923, 10], [242, 1004, 10], [319, 1053, 10], [145, 1076, 10], [10, 985, 10],
];
const LINHAS = [
  'M10.7 476.5 406.7 120.5',
  'M11.4 475.6 526.3 349.1',
  'M12.2 477.0 205.1 512.5 300.1 537.5 516.2 606.5',
  'M409.3 121.3 517.6 329.3 527.5 351.9 529.5 400.0 528.8 420.0 516 594.8',
  'M654.2 209.1 724 300.0 780 423.8 746.5 452.1 684 475.0 516 607',
  'M655.4 210.5 646.8 250.5 640.5 270.1 633.8 297.5 621 340.0 608.2 390.5 578.6 494.4 542.2 562.6 537.4 569.3 523.2 594',
  'M736.1 162.3 755 215.0 769.1 260.9 774 280.2 783 340.9 780.7 415.7 767 559.8 724.1 694.6 644.2 830.4 556.3 922.3 543.6 932.5 537.9 938.4 489.4 976.2 419.6 1014.1 350.1 1041.3 318.9 1052.5 229.9 1073.5 145 1078.5 132.9 1078.3 60 1074.5 1.9 1066.5',
  'M684 475.0 687 500.0 685 524.0 682 599.9 674 730.7 572.1 904.2 565 915',
  'M27.3 559.8 311.9 726.5 383.1 766.0 422.4 842.4 464.4 964.5',
  'M515.5 606.1 465.3 632.0 446.9 640.4 296.1 718.2 43.2 845.1 48 885.0 45 929.7 27.2 964.4 9.6 984.7',
  'M516 607.0 433.5 705.5 383.1 768.1 229.6 893.8',
  'M514.6 606.5 426.5 836.9 424.6 844.7 416.5 853.7 242.4 1004.9 2.1 1029',
  'M45 846.0 130 865.0 229 893.0 243 937.0 242 1004.0 319.3 1049.6',
  'M515.5 607.2 593.5 788.0 564.5 909.9',
  'M242 1003.5 354.9 993.5 462.8 969.5 488.5 957.8 557.2 923.4',
];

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

  protected readonly pontos = PONTOS;
  protected readonly linhas = LINHAS;
  protected readonly ano = new Date().getFullYear();

  /** Dados da rota ativa: frase de destaque. */
  private readonly rota = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => {
        let s = this.router.routerState.snapshot.root;
        while (s.firstChild) s = s.firstChild;
        return {
          hero: (s.data['hero'] as AuthHero | undefined) ?? null,
        };
      }),
    ),
    { initialValue: { hero: null } },
  );
  protected readonly hero = computed(() => this.rota().hero);

  protected destacarErros(evento: Event): void {
    const form = evento.target as HTMLFormElement;
    if (form.classList.contains('ng-invalid')) destacarErros(form);
  }
}
