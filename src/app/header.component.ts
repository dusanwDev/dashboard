import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SuperbaseService } from './services/superbase.service';
import { NgIf } from '@angular/common';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [RouterLink, NgIf],
  template: `
    <header class="w-full flex items-center justify-between px-6 py-3 bg-[#181A20] text-white shadow z-50" role="banner">
      <nav class="flex items-center gap-8" aria-label="Main navigation">
        <a href="/" class="flex items-center gap-2 font-bold text-xl text-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-400" aria-label="Stock Market Home">
          <span class="pi pi-circle-on text-2xl" aria-hidden="true"></span>
          <span class="sr-only">Stock Market</span>
          <span aria-hidden="true">STOCK<span class="text-white">MARKET</span></span>
        </a>
      </nav>
      <div class="flex items-center gap-3 relative">
        <button class="p-2 rounded hover:bg-[#23262F] focus:outline-none focus:ring-2 focus:ring-yellow-400" aria-label="Search">
          <span class="pi pi-search text-xl" aria-hidden="true"></span>
        </button>
        <ng-container *ngIf="user(); else guestLinks">
          <div class="flex items-center gap-2 cursor-pointer group relative" (click)="toggleDropdown()">
            <div class="w-10 h-10 rounded-full bg-yellow-400 flex items-center justify-center font-bold text-lg text-black">
              {{ initials() }}
            </div>
            <div class="flex flex-col text-left">
              <span class="font-semibold text-white leading-tight">{{ fullName() }}</span>
            </div>
            <span class="pi pi-chevron-down text-yellow-400 ml-1"></span>
            <div *ngIf="dropdownOpen()" class="absolute right-0 top-12 bg-[#23262F] border border-gray-700 rounded-lg shadow-lg min-w-[180px] z-50 flex flex-col">
              <a routerLink="/personal-data" class="px-4 py-2 text-white hover:bg-[#181A20] rounded-t-lg">Personal Data</a>
              <button (click)="logout()" class="px-4 py-2 text-left text-red-400 hover:bg-[#181A20] rounded-b-lg">Log Out</button>
            </div>
          </div>
        </ng-container>
        <ng-template #guestLinks>
          <a routerLink="/login" class="px-4 py-1.5 rounded bg-[#23262F] text-white font-semibold hover:bg-[#23262F]/80 focus:outline-none focus:ring-2 focus:ring-yellow-400" role="button">Log In</a>
          <a routerLink="/signup" class="px-4 py-1.5 rounded bg-yellow-400 text-black font-semibold hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-400" role="button">Sign Up</a>
        </ng-template>
      </div>
    </header>
  `,
  styles: [`
    .min-w-180 { min-width: 180px; }
  `]
})
export class HeaderComponent {
  private superbaseService = inject(SuperbaseService);
  user = signal<any>(null);
  dropdownOpen = signal(false);

  constructor() {
    this.loadUser();
    this.superbaseService.userUpdated$.subscribe(() => {
      this.loadUser();
    });
  }

  async loadUser() {
    const { data } = await this.superbaseService.supabase.auth.getUser();
    this.user.set(data.user);
  }

  initials = computed(() => {
    const u = this.user();
    if (!u) return '';
    const meta = u.user_metadata || {};
    const first = (meta.first_name || '').charAt(0).toUpperCase();
    const last = (meta.last_name || '').charAt(0).toUpperCase();
    return `${first}${last}`;
  });

  fullName = computed(() => {
    const u = this.user();
    if (!u) return '';
    const meta = u.user_metadata || {};
    return `${meta.first_name || ''} ${meta.last_name || ''}`.trim();
  });

  toggleDropdown() {
    this.dropdownOpen.set(!this.dropdownOpen());
  }

  async logout() {
    await this.superbaseService.logout();
    this.user.set(null);
    this.dropdownOpen.set(false);
    window.location.reload();
  }
} 