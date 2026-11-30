import { Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ContactService } from '../../contacts/contact.service';
import { errorMessage } from '../../core/error-message';
import { ContactPayload } from '../../core/models';

/**
 * Formulaire de création (/contacts/new) et de modification (/contacts/:id/edit).
 * Les longueurs max reprennent la configuration EF (ContactConfiguration).
 */
@Component({
  selector: 'app-contact-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './contact-form.html',
})
export class ContactForm {
  private readonly contactService = inject(ContactService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Paramètre de route :id (absent en création) */
  readonly id = input<string>();

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.group({
    nomPrenom: ['', [Validators.required, Validators.maxLength(160)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(80)]],
    telephone: ['', [Validators.required, Validators.pattern(/^\+?[0-9 ]{7,20}$/), Validators.maxLength(20)]],
    localization: ['', [Validators.maxLength(200)]],
  });

  ngOnInit(): void {
    const id = Number(this.id());
    if (!this.isEdit()) return;

    this.loading.set(true);
    this.contactService.getById(id).subscribe({
      next: (contact) => {
        this.form.patchValue(contact);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Contact introuvable.'));
        this.loading.set(false);
      },
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    const raw = this.form.getRawValue();
    const payload: ContactPayload = {
      nomPrenom: raw.nomPrenom.trim(),
      email: raw.email.trim(),
      telephone: raw.telephone.replace(/\s+/g, ''),
      localization: raw.localization.trim(),
    };

    const request$ = this.isEdit()
      ? this.contactService.update(Number(this.id()), payload)
      : this.contactService.create(payload);

    request$.subscribe({
      next: () =>
        this.router.navigate(['/contacts'], {
          queryParams: { saved: this.isEdit() ? 'updated' : 'created' },
        }),
      error: (err) => {
        this.error.set(errorMessage(err, 'Enregistrement impossible.'));
        this.saving.set(false);
      },
    });
  }

  protected showError(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.touched && control.invalid;
  }
}
