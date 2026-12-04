import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();

  const autenticada = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(autenticada).pipe(
    catchError((erro: HttpErrorResponse) => {
      const rotaPublica = req.url.includes('/usuarios/');
      if (erro.status === 401 && !rotaPublica) {
        auth.encerrarSessao();
        router.navigate(['/login'], { queryParams: { expirada: 1 } });
      }
      return throwError(() => erro);
    }),
  );
};
