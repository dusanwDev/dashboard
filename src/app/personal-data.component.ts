import { Component, ChangeDetectionStrategy, ChangeDetectorRef, OnInit } from '@angular/core';
import { SuperbaseService } from './services/superbase.service';
import { FormsModule } from '@angular/forms';
import { NgIf } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-personal-data',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgIf],
  animations: [
    trigger('fadeInOut', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-20px)' }),
        animate('300ms ease', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('300ms ease', style({ opacity: 0, transform: 'translateY(-20px)' }))
      ])
    ])
  ],
  template: `
    <main class="min-h-screen flex items-center justify-center bg-[#181A20] px-4 py-8">
      <section class="w-full max-w-md bg-[#23262F] rounded-2xl shadow-lg p-8 flex flex-col gap-6 items-center" aria-label="Personal Data form">
        <h1 class="text-3xl font-extrabold text-white w-full text-left mb-2">Personal Data</h1>
        <form class="w-full flex flex-col gap-4" (ngSubmit)="save()">
          <label for="firstName" class="text-sm font-semibold text-white mb-1">First Name</label>
          <input id="firstName" name="firstName" [(ngModel)]="firstName" type="text" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" required />
          <label for="lastName" class="text-sm font-semibold text-white mb-1">Last Name</label>
          <input id="lastName" name="lastName" [(ngModel)]="lastName" type="text" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" required />
          <label for="country" class="text-sm font-semibold text-white mb-1">Country</label>
          <input id="country" name="country" [(ngModel)]="country" type="text" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" required />
          <label for="city" class="text-sm font-semibold text-white mb-1">City</label>
          <input id="city" name="city" [(ngModel)]="city" type="text" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" required />
          <button type="submit" class="w-full px-4 py-3 rounded bg-yellow-400 text-black font-bold text-lg mt-2 hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-400" [disabled]="loading">{{ loading ? 'Saving...' : 'Save Changes' }}</button>
          <div *ngIf="error" class="text-red-500 text-sm mt-2">{{ error }}</div>
        </form>
      </section>
      <div
        *ngIf="showSnackbar"
        @fadeInOut
        class="fixed top-6 right-6 bg-green-500 text-white px-6 py-3 rounded shadow-lg transition-opacity duration-300 z-50"
      >
        {{ snackbarMessage }}
      </div>
    </main>
  `,
  styles: [``]
})
export class PersonalDataComponent implements OnInit {
  firstName = '';
  lastName = '';
  country = '';
  city = '';
  loading = false;
  error = '';
  showSnackbar = false;
  snackbarMessage = '';

  constructor(private superbaseService: SuperbaseService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.loadUser();
  }

  async loadUser() {
    const { data } = await this.superbaseService.supabase.auth.getUser();
    const meta = data.user?.user_metadata || {};
    this.firstName = meta['first_name'] || '';
    this.lastName = meta['last_name'] || '';
    this.country = meta['country'] || '';
    this.city = meta['city'] || '';
    this.cdr.markForCheck();
  }

  async save() {
    this.error = '';
    this.loading = true;
    const { error } = await this.superbaseService.supabase.auth.updateUser({
      data: {
        first_name: this.firstName,
        last_name: this.lastName,
        country: this.country,
        city: this.city
      }
    });
    this.loading = false;
    if (error) {
      this.error = error.message;
      this.cdr.markForCheck();
    } else {
      this.showSuccessSnackbar('Personal data updated!');
      this.superbaseService.userUpdated$.next();
      this.cdr.markForCheck();
    }
  }

  showSuccessSnackbar(message: string) {
    this.snackbarMessage = message;
    this.showSnackbar = true;
    setTimeout(() => {
      this.showSnackbar = false;
      this.snackbarMessage = '';
      this.cdr.markForCheck();
    }, 3000);
  }
} 