import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { API_URL } from './api.config';
import { AuthService } from './auth.service';

const withToken = (req: HttpRequest<unknown>, token: string) =>
  req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

/**
 * Ajoute le jeton JWT aux appels de l'API.
 * Sur un 401 (jeton expiré — il ne dure qu'1 minute), tente un refresh puis rejoue la requête une fois.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  const isApiCall = req.url.startsWith(API_URL);
  const isAuthCall = req.url.startsWith(`${API_URL}/authenticate/`);
  const token = auth.accessToken();

  if (!isApiCall || isAuthCall || !token) {
    return next(req);
  }

  return next(withToken(req, token)).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401) {
        return throwError(() => err);
      }

      return auth.refresh().pipe(
        catchError((refreshErr: unknown) => {
          auth.logout({ expired: true });
          return throwError(() => refreshErr);
        }),
        switchMap((newToken) => next(withToken(req, newToken))),
      );
    }),
  );
};
