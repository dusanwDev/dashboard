import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SuperbaseService } from './services/superbase.service';

export const authGuard: CanActivateFn = async () => {
  const superbaseService = inject(SuperbaseService);
  const router = inject(Router);
  const { data } = await superbaseService.supabase.auth.getUser();
  if (!data.user) {
    router.navigate(['/login']);
    return false;
  }
  return true;
}; 