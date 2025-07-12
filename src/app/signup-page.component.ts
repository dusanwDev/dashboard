import { Component, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { SuperbaseService } from './services/superbase.service';
import { FormsModule } from '@angular/forms';
import { NgIf } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-signup-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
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
      <section class="w-full max-w-md bg-[#23262F] rounded-2xl shadow-lg p-8 flex flex-col gap-6 items-center" aria-label="Sign up form">
        <h1 class="text-3xl font-extrabold text-white w-full text-left mb-2">Sign Up</h1>
        <form class="w-full flex flex-col gap-4" role="form" aria-label="Sign up form" autocomplete="off" (ngSubmit)="signUp()">
          <label for="signup-firstname" class="text-sm font-semibold text-white mb-1">First Name</label>
          <input id="signup-firstname" name="firstName" [(ngModel)]="firstName" type="text" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="First Name" aria-label="First Name" required />
          <label for="signup-lastname" class="text-sm font-semibold text-white mb-1">Last Name</label>
          <input id="signup-lastname" name="lastName" [(ngModel)]="lastName" type="text" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Last Name" aria-label="Last Name" required />
          <label for="signup-email" class="text-sm font-semibold text-white mb-1">Email</label>
          <input id="signup-email" name="email" [(ngModel)]="email" type="email" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Email address" aria-label="Email" required />
          <label for="signup-password" class="text-sm font-semibold text-white mb-1">Password</label>
          <input id="signup-password" name="password" [(ngModel)]="password" type="password" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Password" aria-label="Password" required (input)="validatePassword()" />
          <label for="signup-confirm" class="text-sm font-semibold text-white mb-1">Confirm Password</label>
          <input id="signup-confirm" name="confirmPassword" [(ngModel)]="confirmPassword" type="password" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Confirm Password" aria-label="Confirm Password" required />
          <label for="signup-country" class="text-sm font-semibold text-white mb-1">Country</label>
          <input id="signup-country" name="country" [(ngModel)]="country" type="text" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Country" aria-label="Country" required />
          <label for="signup-city" class="text-sm font-semibold text-white mb-1">City</label>
          <input id="signup-city" name="city" [(ngModel)]="city" type="text" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="City" aria-label="City" required />
          <div *ngIf="password && !passwordStrong" class="text-red-500 text-xs">Password must be at least 8 characters, include uppercase, lowercase, number, and special character.</div>
          <div *ngIf="confirmPassword && password !== confirmPassword" class="text-red-500 text-xs">Passwords do not match.</div>
          <button type="submit" class="w-full px-4 py-3 rounded bg-yellow-400 text-black font-bold text-lg mt-2 hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-400" [disabled]="loading || !passwordStrong || password !== confirmPassword">{{ loading ? 'Signing up...' : 'Sign Up' }}</button>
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
export class SignUpPageComponent {
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  confirmPassword = '';
  error = '';
  success = '';
  loading = false;
  passwordStrong = false;
  country = '';
  city = '';
  showSnackbar = false;
  snackbarMessage = '';

  constructor(private superbaseService: SuperbaseService, private cdr: ChangeDetectorRef) {}

  validatePassword() {
    // At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
    this.passwordStrong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/.test(this.password);
  }

  async signUp() {
    this.error = '';
    this.success = '';
    if (!this.firstName.trim() || !this.lastName.trim()) {
      this.error = 'First and last name are required.';
      this.cdr.markForCheck();
      return;
    }
    if (!this.country.trim() || !this.city.trim()) {
      this.error = 'Country and city are required.';
      this.cdr.markForCheck();
      return;
    }
    if (!this.passwordStrong) {
      this.error = 'Password is not strong enough.';
      this.cdr.markForCheck();
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.error = 'Passwords do not match.';
      this.cdr.markForCheck();
      return;
    }

    this.loading = true;
    const { error } = await this.superbaseService.supabase.auth.signUp({
      email: this.email,
      password: this.password,
      options: {
        data: {
          first_name: this.firstName,
          last_name: this.lastName,
          country: this.country,
          city: this.city
        }
      }
    });
    this.loading = false;
    if (error) {
      this.error = error.message;
      this.cdr.markForCheck();
    } else {
      this.showSuccessSnackbar('Signup successful! Please check your email to confirm your account.');
      this.firstName = '';
      this.lastName = '';
      this.email = '';
      this.password = '';
      this.confirmPassword = '';
      this.country = '';
      this.city = '';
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