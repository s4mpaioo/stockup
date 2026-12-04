import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';

export const OPCOES_DIAS_AVISO = [3, 5, 7];
const PADRAO_DIAS_AVISO = 5;

/** Preferências que ficam neste navegador, por usuário. */
@Injectable({ providedIn: 'root' })
export class PreferenciasService {
  private readonly auth = inject(AuthService);
  readonly diasAviso = signal(this.lerDias());

  definirDiasAviso(dias: number): void {
    this.diasAviso.set(dias);
    try {
      localStorage.setItem(this.chave(), String(dias));
    } catch {
      /* storage bloqueado: vale só até recarregar */
    }
  }

  /** Relê ao trocar de usuário. */
  recarregar(): void {
    this.diasAviso.set(this.lerDias());
  }

  private chave(): string {
    return `stockup.avisoDias.${this.auth.usuario()?.id}`;
  }

  private lerDias(): number {
    try {
      const v = Number(localStorage.getItem(this.chave()));
      return OPCOES_DIAS_AVISO.includes(v) ? v : PADRAO_DIAS_AVISO;
    } catch {
      return PADRAO_DIAS_AVISO;
    }
  }
}
