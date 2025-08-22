import { Component, ChangeDetectionStrategy, inject, ChangeDetectorRef } from '@angular/core';
import { SuperbaseService } from './services/superbase.service';
import { FormsModule } from '@angular/forms';
import { NgIf } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [FormsModule, NgIf],
  template: `
    <main class="min-h-screen flex items-center justify-center bg-[#181A20] px-4 py-8">
      <section class="w-full max-w-md bg-[#23262F] rounded-2xl shadow-lg p-8 flex flex-col gap-6 items-center" aria-label="Login form">
        <h1 class="text-3xl font-extrabold text-white w-full text-left mb-2">Log in</h1>
        <form class="w-full flex flex-col gap-4" role="form" aria-label="Login form" autocomplete="off" (ngSubmit)="login()">
          <label for="login-email" class="text-sm font-semibold text-white mb-1">Email</label>
          <input id="login-email" name="email" [(ngModel)]="email" type="email" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Email address" aria-label="Email" required />
          <p *ngIf="error" class="text-red-500 text-sm mt-0">{{ error }}</p>
          <label for="login-password" class="text-sm font-semibold text-white mb-1">Password</label>
          <input id="login-password" name="password" [(ngModel)]="password" type="password" class="w-full px-4 py-3 rounded border border-gray-600 bg-[#181A20] text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" placeholder="Password" aria-label="Password" required />
          <button type="submit" class="w-full px-4 py-3 rounded bg-yellow-400 text-black font-bold text-lg mt-2 hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-400" [disabled]="loading">{{ loading ? 'Logging in...' : 'Login' }}</button>
          <button type="button" (click)="loginAsDemo()" class="w-full px-4 py-3 rounded bg-yellow-400 text-black font-bold text-lg mt-2 hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-400" [disabled]="loading">{{ loading ? 'Logging in...' : 'Login As Demo User' }}</button>
        </form>
      </section>
    </main>
  `,
  styles: [``]
})
export class LoginPageComponent {
  email = '';
  password = '';
  error = '';
  loading = false;
  router = inject(Router);
  

  constructor(private supabaseService: SuperbaseService, private cdr: ChangeDetectorRef) {}

  async login() {
    this.loading = true;
    this.error = '';
    const { error } = await this.supabaseService.signIn(this.email, this.password);
    this.loading = false;
    if (error) {
      this.error = error.message;
      alert(this.error);
      this.cdr.markForCheck();
    } else {
      this.supabaseService.userUpdated$.next();
      this.router.navigate(['/overview']);
    }
  }

  async loginAsDemo() {
    this.loading = true;
    this.error = '';
    const demoEmail = '1_manager@yopmail.com';
    const demoPassword = 'Test1234!';
    
    const { error } = await this.supabaseService.signIn(demoEmail, demoPassword);
    this.loading = false;
    if (error) {
      this.error = error.message;
      alert(this.error);
      this.cdr.markForCheck();
    } else {
      this.supabaseService.userUpdated$.next();
      this.router.navigate(['/overview']);
    }
  }
} 