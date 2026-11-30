import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ContactService } from '../../contacts/contact.service';
import { errorMessage } from '../../core/error-message';
import { Contact } from '../../core/models';

@Component({
  selector: 'app-contact-list',
  imports: [RouterLink],
  templateUrl: './contact-list.html',
})
export class ContactList {
  private readonly contactService = inject(ContactService);

  /** Message après création / modification (?saved=created|updated) */
  readonly saved = input<string>();

  protected readonly contacts = signal<Contact[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly search = signal('');
  /** Contact dont on demande la confirmation de suppression */
  protected readonly confirmId = signal<number | null>(null);
  protected readonly deletingId = signal<number | null>(null);

  protected readonly filtered = computed(() => {
    const q = normalize(this.search());
    const list = [...this.contacts()].sort((a, b) => a.nomPrenom.localeCompare(b.nomPrenom, 'fr'));
    if (!q) return list;
    return list.filter((c) =>
      [c.nomPrenom, c.email, c.telephone, c.localization].some((v) => normalize(v).includes(q)),
    );
  });

  ngOnInit(): void {
    const saved = this.saved();
    if (saved === 'created') this.notice.set('Contact ajouté.');
    if (saved === 'updated') this.notice.set('Contact mis à jour.');
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.contactService.getAll().subscribe({
      next: (contacts) => {
        this.contacts.set(contacts);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Impossible de charger les contacts.'));
        this.loading.set(false);
      },
    });
  }

  protected remove(contact: Contact): void {
    this.deletingId.set(contact.id);
    this.notice.set(null);
    this.error.set(null);
    this.contactService.delete(contact.id).subscribe({
      next: () => {
        this.contacts.update((list) => list.filter((c) => c.id !== contact.id));
        this.notice.set(`${contact.nomPrenom} a été supprimé.`);
        this.confirmId.set(null);
        this.deletingId.set(null);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Suppression impossible.'));
        this.deletingId.set(null);
      },
    });
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join('');
  }
}

function normalize(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
