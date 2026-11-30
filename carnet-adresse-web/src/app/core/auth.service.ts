import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, tap, throwError } from 'rxjs';

import { API_URL } from './api.config';
import { ApiMessage, AuthResponse, RegisterPayload } from './models';

const STORAGE_KEY = 'carnet-adresse.session';
const AUTH_URL = `${API_URL}/authenticate`;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _session = signal<AuthResponse | null>(readStoredSession());
  /** Rafraîchissement en cours, partagé entre les requêtes qui reçoivent un 401 en même temps. */
  private refreshInFlight$: Observable<string> | null = null;

  readonly session = this._session.asReadonly();
  readonly isLoggedIn = computed(() => this._session() !== null);
  readonly username = computed(() => this._session()?.username ?? '');

  accessToken(): string | null {
    return this._session()?.token ?? null;
  }

  login(username: string, password: string): Observable<void> {
    return this.http
      .post<AuthResponse>(`${AUTH_URL}/login`, { username, password })
      .pipe(
        tap((session) => this.saveSession(session)),
        map(() => undefined),
      );
  }

  register(payload: RegisterPayload): Observable<ApiMessage> {
    return this.http.post<ApiMessage>(`${AUTH_URL}/register`, payload);
  }

  /** Échange le jeton expiré contre une nouvelle paire et renvoie le nouveau jeton d'accès. */
  refresh(): Observable<string> {
    const session = this._session();
    if (!session) {
      return throwError(() => new Error('Aucune session à rafraîchir.'));
    }

    this.refreshInFlight$ ??= this.http
      .post<AuthResponse>(`${AUTH_URL}/refresh-token`, {
        accessToken: session.token,
        refreshToken: session.refreshToken,
      })
      .pipe(
        tap((fresh) => this.saveSession(fresh)),
        map((fresh) => fresh.token),
        finalize(() => (this.refreshInFlight$ = null)),
        shareReplay(1),
      );

    return this.refreshInFlight$;
  }

  /** Déconnexion : révoque le refresh token côté API (sans bloquer), vide la session et renvoie au login. */
  logout(options: { expired?: boolean } = {}): void {
    const refreshToken = this._session()?.refreshToken;
    if (refreshToken) {
      this.http
        .post(`${AUTH_URL}/revoke`, { refreshToken })
        .pipe(catchError(() => of(null)))
        .subscribe();
    }

    this.clearSession();
    this.router.navigate(['/login'], {
      queryParams: options.expired ? { expired: 1 } : {},
    });
  }

  private saveSession(session: AuthResponse): void {
    this._session.set(session);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      /* stockage indisponible : la session reste en mémoire */
    }
  }

  private clearSession(): void {
    this._session.set(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* rien à faire */
    }
  }
}

function readStoredSession(): AuthResponse | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthResponse) : null;
  } catch {
    return null;
  }
}
