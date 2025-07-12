import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./landing-page.component').then(m => m.LandingPageComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./login-page.component').then(m => m.LoginPageComponent)
  },
  {
    path: 'signup',
    loadComponent: () => import('./signup-page.component').then(m => m.SignUpPageComponent)
  },
  {
    path: 'overview',
    canActivate: [() => import('./auth.guard').then(m => m.authGuard)],
    loadComponent: () => import('./overview-page.component').then(m => m.OverviewPageComponent)
  },
  {
    path: 'favorites',
    loadComponent: () => import('./overview-page.component').then(m => m.OverviewPageComponent)
  },
  {
    path: 'ai-analysis',
    loadComponent: () => import('./overview-page.component').then(m => m.OverviewPageComponent)
  },
  {
    path: 'auth/callback',
    loadComponent: () => import('./auth-callback.component').then(m => m.AuthCallbackComponent)
  },
  {
    path: 'personal-data',
    loadComponent: () => import('./personal-data.component').then(m => m.PersonalDataComponent)
  },
  {
    path: '**',
    loadComponent: () => import('./not-found-page.component').then(m => m.NotFoundPageComponent)
  }
];
