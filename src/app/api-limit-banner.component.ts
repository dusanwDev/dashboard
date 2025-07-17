import { Component, Input, Output, EventEmitter, OnDestroy, ChangeDetectorRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-api-limit-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="show" class="bg-red-600 text-white p-4 text-center z-50 shadow-lg">
      <div class="flex items-center justify-center gap-2">
        <i class="pi pi-exclamation-triangle"></i>
        <span>{{ message }} Try again in {{ countdown() }} seconds.</span>
      </div>
    </div>
  `
})
export class ApiLimitBannerComponent implements OnDestroy {
  @Input() show = false;
  @Input() message = 'API rate limit exceeded.';
  @Output() onHide = new EventEmitter<void>();

  countdown = signal(60);
  private bannerInterval: any;

  constructor(private cdr: ChangeDetectorRef) {}

  startCountdown(seconds: number = 60) {
    this.countdown.set(seconds);
    
    // Clear any existing interval
    if (this.bannerInterval) {
      clearInterval(this.bannerInterval);
    }
    
    // Start countdown
    this.bannerInterval = setInterval(() => {
      const currentCount = this.countdown();
      if (currentCount <= 1) {
        this.hideBanner();
      } else {
        this.countdown.set(currentCount - 1);
        this.cdr.markForCheck();
      }
    }, 1000);
  }

  private hideBanner() {
    this.show = false;
    if (this.bannerInterval) {
      clearInterval(this.bannerInterval);
      this.bannerInterval = null;
    }
    this.onHide.emit();
    this.cdr.markForCheck();
  }

  ngOnDestroy() {
    if (this.bannerInterval) {
      clearInterval(this.bannerInterval);
    }
  }
} 