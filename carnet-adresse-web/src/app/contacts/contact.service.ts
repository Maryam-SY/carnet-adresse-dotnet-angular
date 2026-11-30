import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../core/api.config';
import { Contact, ContactPayload } from '../core/models';

@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/contacts`;

  getAll(): Observable<Contact[]> {
    return this.http.get<Contact[]>(this.url);
  }

  getById(id: number): Observable<Contact> {
    return this.http.get<Contact>(`${this.url}/${id}`);
  }

  create(payload: ContactPayload): Observable<Contact> {
    return this.http.post<Contact>(this.url, payload);
  }

  update(id: number, payload: ContactPayload): Observable<Contact> {
    return this.http.put<Contact>(`${this.url}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
