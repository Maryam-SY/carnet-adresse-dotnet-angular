import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth.guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'contacts' },
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Connexion · Carnet d’adresses',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Inscription · Carnet d’adresses',
    loadComponent: () => import('./pages/register/register').then((m) => m.Register),
  },
  {
    path: 'contacts',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        title: 'Mes contacts · Carnet d’adresses',
        loadComponent: () => import('./pages/contacts/contact-list').then((m) => m.ContactList),
      },
      {
        path: 'new',
        title: 'Nouveau contact · Carnet d’adresses',
        loadComponent: () => import('./pages/contacts/contact-form').then((m) => m.ContactForm),
      },
      {
        path: ':id/edit',
        title: 'Modifier un contact · Carnet d’adresses',
        loadComponent: () => import('./pages/contacts/contact-form').then((m) => m.ContactForm),
      },
    ],
  },
  { path: '**', redirectTo: 'contacts' },
];
