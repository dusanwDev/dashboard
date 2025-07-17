import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

interface FavoriteToken {
  symbol: string;
  price: string;
  change: string;
  icon: string;
}

@Component({
  selector: 'app-favorites-summary',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      <div *ngIf="sp500Favorites.length > 0" class="bg-[#181A20] rounded-2xl border border-[#393B41] shadow p-5 flex flex-col gap-1 min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
        <div class="flex justify-between items-center mb-1 w-full">
          <span class="font-semibold text-white text-lg">Favorite S&P 500 stocks</span>
          <a (click)="onGoToFavorites('S&P 500')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
        </div>
        <div *ngFor="let t of hotTokens" class="flex justify-between items-center py-1 w-full">
          <span class="font-bold text-white text-lg">{{t.symbol}}</span>
          <span class="font-bold text-white text-lg">{{t.price}}</span>
        </div>
      </div>
      
      <div *ngIf="nasdaqFavorites.length > 0" class="bg-[#181A20] rounded-2xl border border-[#393B41] p-4 flex flex-col gap-1 min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
        <div class="flex justify-between items-center mb-1 w-full">
          <span class="font-semibold text-white">Favorite NASDAQ stocks</span>
          <a (click)="onGoToFavorites('NASDAQ')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
        </div>
        <div *ngFor="let t of newTokens" class="flex justify-between items-center py-1 w-full">
          <span class="font-bold text-white text-lg">{{t.symbol}}</span>
          <span class="font-bold text-white text-lg">{{t.price}}</span>
        </div>
      </div>
      
      <div *ngIf="nyseFavorites.length > 0" class="bg-[#181A20] p-4 flex flex-col gap-1 rounded-2xl border border-[#393B41] min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
        <div class="flex justify-between items-center mb-1 w-full">
          <span class="font-semibold text-white">Favorite NYSE stocks</span>
          <a (click)="onGoToFavorites('NYSE')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
        </div>
        <div *ngFor="let t of gainers" class="flex justify-between items-center py-1 w-full">
          <span class="font-bold text-white text-lg">{{t.symbol}}</span>
          <span class="font-bold text-white text-lg">{{t.price}}</span>
        </div>
      </div>
    </div>
  `
})
export class FavoritesSummaryComponent {
  @Input() sp500Favorites: any[] = [];
  @Input() nasdaqFavorites: any[] = [];
  @Input() nyseFavorites: any[] = [];
  @Input() hotTokens: FavoriteToken[] = [];
  @Input() newTokens: FavoriteToken[] = [];
  @Input() gainers: FavoriteToken[] = [];
  
  @Output() goToFavorites = new EventEmitter<string>();

  onGoToFavorites(market: string) {
    this.goToFavorites.emit(market);
  }
} 