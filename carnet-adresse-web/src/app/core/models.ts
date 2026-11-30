/** Réponse de /authenticate/login et /authenticate/refresh-token */
export interface AuthResponse {
  token: string;
  refreshToken: string;
  expiration: string;
  username: string;
  email: string | null;
  roles: string[];
}

/** Réponse simple { status, message } renvoyée par l'API (register, erreurs d'auth) */
export interface ApiMessage {
  status: string;
  message: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface Contact {
  id: number;
  nomPrenom: string;
  email: string;
  telephone: string;
  localization: string;
}

export type ContactPayload = Omit<Contact, 'id'>;
