import { HttpErrorResponse } from '@angular/common/http';

/**
 * Transforme une erreur HTTP de l'API en message lisible.
 * Gère : ProblemDetails (detail / errors), { status, message } et l'API injoignable.
 */
export function errorMessage(err: unknown, fallback = 'Une erreur est survenue.'): string {
  if (!(err instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (err.status === 0) {
    return "Impossible de joindre l'API. Vérifiez qu'elle tourne sur http://localhost:5164.";
  }

  const body = err.error;
  if (body && typeof body === 'object') {
    if (body.errors && typeof body.errors === 'object') {
      const messages = Object.values(body.errors as Record<string, string[]>).flat();
      if (messages.length) return messages.join(' ');
    }
    if (typeof body.detail === 'string' && body.detail) return body.detail;
    if (typeof body.message === 'string' && body.message) return body.message;
    if (typeof body.title === 'string' && body.title) return body.title;
  }

  if (err.status === 401) return 'Session expirée, veuillez vous reconnecter.';
  if (err.status === 403) return "Vous n'avez pas les droits pour cette action.";
  return fallback;
}
