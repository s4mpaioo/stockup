import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Só deixa entrar em rotas internas quem está logado. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.logado() || inject(Router).createUrlTree(['/login'], { queryParams: { voltar: state.url } });
};

/** Quem já está logado não precisa ver login/cadastro: vai direto para o app. */
export const visitanteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return !auth.logado() || inject(Router).createUrlTree(['/app']);
};

/** Área logada que depende da loja: sem loja conhecida, vai para a configuração. */
export const lojaGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.lojaId() !== null || inject(Router).createUrlTree(['/app/loja']);
};
