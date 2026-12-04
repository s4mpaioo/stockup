import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.logado() || inject(Router).createUrlTree(['/login'], { queryParams: { voltar: state.url } });
};

export const visitanteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return !auth.logado() || inject(Router).createUrlTree(['/app']);
};

export const lojaGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.lojaId() !== null || inject(Router).createUrlTree(['/app/loja']);
};
