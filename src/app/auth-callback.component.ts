import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SuperbaseService } from './services/superbase.service';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  template: `
    <div class="fixed inset-0 flex items-center justify-center bg-[#181A20] z-50">
      <div class="flex flex-col items-center gap-4">
        <div class="w-16 h-16 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
        <div class="text-white text-lg mt-4">Signing you in...</div>
      </div>
    </div>
  `,
  styles: [`
    .animate-spin {
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `]
})
export class AuthCallbackComponent implements OnInit {
  constructor(private supabaseService: SuperbaseService, private router: Router) {}

  async ngOnInit() {
    // Parse the hash fragment and set the session
    if (window.location.hash) {
      const params = new URLSearchParams(window.location.hash.substring(1));
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (access_token && refresh_token) {
        await this.supabaseService.supabase.auth.setSession({ access_token, refresh_token });
      }
    }
    this.router.navigate(['/overview']);
  }
} 