import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  template: `
    <div class="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div class="flex items-center font-bold text-black-200 text-[8rem] mb-8">
        <span>4</span>
        <span class="relative flex flex-col items-center mx-4">
          <span class="w-24 h-24 border-4 border-gray-800 rounded-full bg-white flex items-center justify-center relative z-10">
            <span class="text-5xl text-gray-800">&times;</span>
          </span>
          <span class="absolute left-2/3 top-[85%] w-8 h-2 bg-yellow-400 rounded transform rotate-45 z-0"></span>
        </span>
        <span>4</span>
      </div>
      <div class="text-2xl text-gray-800 text-center mt-8">
        Sorry! The page you're looking for cannot be found.
        <button (click)="goHome()" class="text-yellow-400 underline font-medium ml-2 hover:text-yellow-600 cursor-pointer bg-transparent border-0 outline-none">Go to Homepage</button>
      </div>
    </div>
  `
})
export class NotFoundPageComponent {
  router = inject(Router);
goHome() {
  this.router.navigate(['/']);
}
} 