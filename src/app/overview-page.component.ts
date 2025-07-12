import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { NgClass, NgFor, NgIf } from '@angular/common';
import { TableModule } from 'primeng/table';
import { FinnhubService } from './services/finnhub.service';
import { forkJoin, of, Subject } from 'rxjs';
import { map } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SuperbaseService } from './services/superbase.service';
import { Table } from 'primeng/table';
import { trigger, transition, style, animate } from '@angular/animations';
import { StockTableComponent } from './stock-table.component';
import { debounceTime, switchMap } from 'rxjs/operators';

interface Token {
  symbol: string;
  name: string;
  price: string;
  change: string;
  volume: string;
  marketCap: string;
  icon: string;
}

@Component({
  selector: 'app-overview-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [NgClass, NgFor, NgIf, TableModule, FormsModule, StockTableComponent],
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
    <main class="min-h-screen bg-[#181A20] px-4 py-8">
      <!-- Tabs -->
      <div class="flex gap-8 text-2xl font-bold mb-8">
        <button *ngFor="let tab of tabs; let i = index" (click)="navigateToTab(tab)" [ngClass]="activeTab() === i ? 'text-yellow-400 border-b-2 border-yellow-400' : 'text-gray-400'" class="focus:outline-none pb-2">{{tab.title}}</button>
      </div>
      <ng-container *ngIf="activeTab() === 0">
        <!-- Overview Content (existing) -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <!-- S&P 500 Card -->
          <div class="bg-[#181A20] rounded-2xl border border-[#393B41] shadow p-5 flex flex-col gap-1 min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
            <div class="flex justify-between items-center mb-1 w-full">
              <span class="font-semibold text-white text-lg">S&amp;P 500</span>
              <a (click)="goToFavorites('S&P 500')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
            </div>
            <div *ngFor="let t of hotTokens" class="flex justify-between items-center py-1 w-full">
              <span class="font-bold text-white text-lg">{{t.symbol}}</span>
              <span class="font-bold text-white text-lg">{{t.price}}</span>
            </div>
          </div>
          <div class="bg-[#181A20] rounded-2xl border border-[#393B41] p-4 flex flex-col gap-1 min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
            <div class="flex justify-between items-center mb-1 w-full">
              <span class="font-semibold text-white">NASDAQ</span>
              <a (click)="goToFavorites('NASDAQ')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
            </div>
            <div *ngFor="let t of newTokens" class="flex justify-between items-center py-1 w-full">
              <span class="font-bold text-white text-lg">{{t.symbol}}</span>
              <span class="font-bold text-white text-lg">{{t.price}}</span>
            </div>
          </div>
          <div class="bg-[#181A20] p-4 flex flex-col gap-1 rounded-2xl border border-[#393B41] min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
            <div class="flex justify-between items-center mb-1 w-full">
              <span class="font-semibold text-white">NYSE</span>
              <a (click)="goToFavorites('NYSE')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
            </div>
            <div *ngFor="let t of gainers" class="flex justify-between items-center py-1 w-full">
              <span class="font-bold text-white text-lg">{{t.symbol}}</span>
              <span class="font-bold text-white text-lg">{{t.price}}</span>
            </div>
          </div>
        </div>
        <!-- Category Tabs -->
        <div class="flex gap-6 text-lg font-medium mb-4">
          <button *ngFor="let cat of categories" (click)="selectCategory(cat)" [ngClass]="activeCategory() === cat ? 'text-yellow-400 border-b-2 border-yellow-400' : 'text-gray-400'" class="pb-2 focus:outline-none">{{cat}}</button>
        </div>

        <!-- Search Input -->
        <div class="flex items-center mb-6" style="width:235px;">
          <input
            type="text"
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event); onSearchChange()"
            placeholder="Search Stock Name"
            style="padding: 0px; padding-left: 10px;"
            class="pl-10 pr-4 h-10 w-[235px] rounded-lg bg-[#23262F] text-gray-300 border border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 placeholder-gray-400 text-base"
          />
        </div>

        <!-- NASDAQ Only Filter -->
        <div *ngIf="activeCategory() === 'NASDAQ'" class="mb-4 flex items-center gap-2">
          <input type="checkbox" id="nasdaqOnly" [checked]="nasdaqOnly()" (change)="toggleNasdaqOnly()" class="accent-yellow-400">
          <label for="nasdaqOnly" class="text-gray-300 text-sm cursor-pointer">Show only NASDAQ companies <span class="font-semibold">not</span> in S&amp;P 500</label>
        </div>
        <!-- NYSE Only Filter -->
        <div *ngIf="activeCategory() === 'NYSE'" class="mb-4 flex items-center gap-2">
          <input type="checkbox" id="nyseOnly" [checked]="nyseOnly()" (change)="toggleNyseOnly()" class="accent-yellow-400">
          <label for="nyseOnly" class="text-gray-300 text-sm cursor-pointer">Show only NYSE companies <span class="font-semibold">not</span> in S&amp;P 500</label>
        </div>

        <!-- Loading Spinner for Stocks -->
        <div *ngIf="loadingStocks()" class="flex justify-center items-center py-12">
          <div class="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
        </div>

        <!-- Show table only if not searching or there are results -->
        <ng-container *ngIf="!loadingStocks() && (!isSearching || pagedStocks.length > 0)">
          <p-table #dt
            [value]="pagedStocks"
            [paginator]="true"
            [rows]="10"
            [totalRecords]="totalRecords"
            [rowsPerPageOptions]="[10]"
            [lazy]="true"
            (onLazyLoad)="onLazyLoad($event)"
            class="p-datatable-sm bg-[#181A20] rounded-xl"
            styleClass="w-full border-separate border-spacing-0"
            [scrollable]="true"
            scrollHeight="500px"
          >
            <ng-template pTemplate="header">
              <tr>
                <th>Symbol</th>
                <th>Description</th>
                <th>Sector</th>
                <th>Sub-Industry</th>
                <th>Price</th>
                <th></th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-stock>
              <tr>
                <td class="text-white border-none">{{stock.symbol}}</td>
                <td class="text-white border-none">{{stock.description}}</td>
                <td class="text-white border-none">{{stock.sector}}</td>
                <td class="text-white border-none">{{stock.subIndustry}}</td>
                <td class="text-white border-none">{{ "$" + stock.price }}</td>
                <td class="text-white border-none">
                  <button class="flex items-center gap-1 text-yellow-400 hover:text-yellow-300 focus:outline-none" (click)="addToFavorites(stock)">
                    <i class="pi pi-star text-lg"></i>
                    <span class="text-xs">Add to Favorites</span>
                  </button>
                </td>
              </tr>
            </ng-template>
          </p-table>
        </ng-container>

        <!-- User-friendly message if searching and no results -->
        <div *ngIf="!loadingStocks() && isSearching && pagedStocks.length === 0" class="flex flex-col items-center justify-center py-12 text-gray-400">
          <i class="pi pi-search text-4xl mb-4"></i>
          <div class="text-lg font-semibold mb-2">No stocks found for your search.</div>
          <div class="text-sm">Try a different symbol or company name.</div>
        </div>

        <div *ngIf="!loadingStocks() && pagedStocks.length === 0 && hasLoadedOnce" class="text-center text-gray-400 py-12">
          No stocks found.
        </div>
      </ng-container>
      <ng-container *ngIf="activeTab() === 1">
        <!-- Favorites Content (summary cards + table) -->

        <app-stock-table
          [pagedStocks]="pagedFavorites"
          [totalRecords]="favoritesTotalRecords"
          [loading]="favoritesLoading()"
          [hasLoadedOnce]="favoritesHasLoadedOnce"
          [markets]="categories"
          [currentMarket]="activeCategory()"
          [searchTerm]="favoritesSearchTerm()"
          actionLabel="Remove from Favorites"
          (action)="removeFromFavorites($event)"
          (marketChange)="selectFavoritesCategory($event)"
          (search)="onFavoritesSearchChange($event)"
          (lazyLoad)="onFavoritesLazyLoad($event)"
        ></app-stock-table>
      </ng-container>
      <ng-container *ngIf="activeTab() === 2">
        <!-- AI Analysis Content -->
        <div class="bg-[#23262F] rounded-xl p-8 text-white text-center text-2xl">AI Analysis coming soon...</div>
      </ng-container>
      <div *ngIf="showSnackbar" class="fixed top-6 right-6 bg-green-500 text-white px-6 py-3 rounded shadow-lg transition-opacity duration-300 z-50">
        {{ snackbarMessage }}
      </div>
    </main>
  `,
  styles: [``]
})
export class OverviewPageComponent implements OnInit {
  navigateToTab(tab: {title: string, route: string}) {
    this.activeTab.set(this.tabs.findIndex(t => t.route === tab.route));
    this.router.navigate([tab.route]);
  }
  tabs = [
    { title: 'Overview', route: '/overview' },
    { title: 'Favorites', route: '/favorites' },
    { title: 'Ai Analysis', route: '/ai-analysis' }
  ];
  activeTab = signal(0);
  categories = ['S&P 500', 'NASDAQ', 'NYSE'];
  activeCategory = signal('S&P 500');
  activeFilter = signal(0);

  hotTokens: { symbol: string; price: string; change: string; icon: string }[] = [];
  newTokens: { symbol: string; price: string; change: string; icon: string }[] = [];
  gainers: { symbol: string; price: string; change: string; icon: string }[] = [];
  topVolume = [
    { symbol: 'BTC', price: '$106.88K', change: '-0.31%', icon: 'pi pi-bitcoin' },
    { symbol: 'ETH', price: '$2.44K', change: '-0.17%', icon: 'pi pi-ethereum' },
    { symbol: 'SOL', price: '$141.91', change: '-1.10%', icon: 'pi pi-ethereum' },
  ];

  tokens: Token[] = [
    { symbol: 'BTC', name: 'Bitcoin', price: '$106,884.30', change: '-0.31%', volume: '$42.38B', marketCap: '$2.13T', icon: 'pi pi-bitcoin' },
    { symbol: 'ETH', name: 'Ethereum', price: '$2,441.46', change: '-0.26%', volume: '$15.38B', marketCap: '$296.24B', icon: 'pi pi-ethereum' },
    { symbol: 'USDT', name: 'TetherUS', price: '$1.00', change: '-0.04%', volume: '$60.65B', marketCap: '$157.53B', icon: 'pi pi-dollar' },
    { symbol: 'XRP', name: 'XRP', price: '$2.09', change: '-3.48%', volume: '$3.31B', marketCap: '$123.87B', icon: 'pi pi-dollar' },
    { symbol: 'BNB', name: 'BNB', price: '$645.02', change: '+0.21%', volume: '$1.40B', marketCap: '$91.13B', icon: 'pi pi-bitcoin' },
    { symbol: 'SOL', name: 'Solana', price: '$141.83', change: '-1.14%', volume: '$3.47B', marketCap: '$76.27B', icon: 'pi pi-ethereum' },
  ];

  rows = 10;
  totalRecords = 0;
  allStocks: { symbol: string; description: string; sector: string; subIndustry: string }[] = [];
  stocks = signal<{ symbol: string; description: string; sector: string; subIndustry: string; price: string; marketCap: string }[]>([]);
  currentPage = 0;
  searchResults: { symbol: string; description: string; sector: string; subIndustry: string }[] = [];
  isSearching = false;

  private finnhub = inject(FinnhubService);
  private http = inject(HttpClient);
  private apiKey = 'd1ej2vhr01qjssrkf1b0d1ej2vhr01qjssrkf1bg';
  private baseUrl = 'https://finnhub.io/api/v1';
  private router = inject(Router);
  private superbaseService = inject(SuperbaseService);
  private cdr = inject(ChangeDetectorRef);
  private route = inject(ActivatedRoute);

  nasdaqOnly = signal(false);
  nyseOnly = signal(false);
  sp500Symbols = new Set<string>();

  searchTerm = signal('');
  searchInput$ = new Subject<string>();
  pagedStocks: { symbol: string; description: string; sector: string; subIndustry: string; price: string; marketCap: string }[] = [];

  loadingStocks = signal(false);
  hasLoadedOnce = false;
  snackbarMessage = '';
  showSnackbar = false;

  pageLoad$ = new Subject<number>();
  quoteCache = new Map<string, number>();

  @ViewChild('dt') dt!: Table;

  // --- FAVORITES LOGIC ---
  allFavorites: any[] = [];
  pagedFavorites: any[] = [];
  favoritesTotalRecords = 0;
  favoritesHasLoadedOnce = false;
  favoritesLoading = signal(false);
  favoritesSearchTerm = signal('');
  sp500Favorites: any[] = [];
  nasdaqFavorites: any[] = [];
  nyseFavorites: any[] = [];

  async fetchFavorites() {
    this.favoritesLoading.set(true);
    try {
      const favorites = await this.superbaseService.getFavorites();
      this.allFavorites = favorites;
      this.filterFavoritesByCategory();
      this.groupFavoritesForSummary();
      this.favoritesHasLoadedOnce = true;
    } finally {
      this.favoritesLoading.set(false);
      this.cdr.markForCheck();
    }
  }

  filterFavoritesByCategory() {
    const filtered = this.allFavorites.filter(f => (f.market || '').toUpperCase() === this.activeCategory().toUpperCase());
    this.favoritesTotalRecords = filtered.length;
    this.pagedFavorites = filtered.slice(0, 10);
  }

  groupFavoritesForSummary() {
    this.sp500Favorites = this.allFavorites.filter(f => (f.market || '').toUpperCase() === 'S&P 500');
    this.nasdaqFavorites = this.allFavorites.filter(f => (f.market || '').toUpperCase() === 'NASDAQ');
    this.nyseFavorites = this.allFavorites.filter(f => (f.market || '').toUpperCase() === 'NYSE');
  }

  selectFavoritesCategory(category: string) {
    this.activeCategory.set(category);
    this.filterFavoritesByCategory();
  }

  onFavoritesSearchChange(term: string) {
    this.favoritesSearchTerm.set(term);
    const filtered = this.allFavorites.filter(f =>
      (f.market || '').toUpperCase() === this.activeCategory().toUpperCase() &&
      (f.symbol.toLowerCase().includes(term.toLowerCase()) || f.description.toLowerCase().includes(term.toLowerCase()))
    );
    this.favoritesTotalRecords = filtered.length;
    this.pagedFavorites = filtered.slice(0, 10);
  }

  onFavoritesLazyLoad(event: any) {
    const pageIndex = event.first / event.rows;
    const filtered = this.allFavorites.filter(f => (f.market || '').toUpperCase() === this.activeCategory().toUpperCase());
    this.pagedFavorites = filtered.slice(pageIndex * 10, (pageIndex + 1) * 10);
  }

  async removeFromFavorites(stock: any) {
    try {
      await this.superbaseService.removeFavorite(stock.symbol, stock.market);
      await this.fetchFavorites();
      this.showSuccessSnackbar('Removed from favorites!');
    } catch (error: any) {
      this.showSuccessSnackbar('Failed to remove from favorites: ' + (error.message || error));
    }
  }

  async ngOnInit() {
    // Set active tab based on route
    this.route.url.subscribe(urlSegments => {
      const path = '/' + (urlSegments[0]?.path || 'overview');
      const tabIdx = this.tabs.findIndex(t => t.route === path);
      this.activeTab.set(tabIdx === -1 ? 0 : tabIdx);
    });
    // Redirect to login if not authenticated
    const { data } = await this.superbaseService.supabase.auth.getUser();
    if (!data.user) {
      this.router.navigate(['/login']);
      return;
    }
    console.log('ngOnInitCalled')
    
    await this.loadFavoritesForSummaryCards();
    await this.fetchFavorites(); // For favorites tab
    this.searchInput$.pipe(debounceTime(500)).subscribe(term => {
      const lowerTerm = term.toLowerCase();
      if (!lowerTerm) {
        this.isSearching = false;
        this.searchResults = [];
        this.loadPage(0);
        return;
      }
      this.isSearching = true;
      this.searchResults = this.allStocks.filter(stock =>
        stock.symbol.toLowerCase().includes(lowerTerm) ||
        stock.description.toLowerCase().includes(lowerTerm)
      );
      this.loadPage(0);
    });
    this.pageLoad$
      .pipe(
        switchMap((pageIndex) => {
          console.log('switchMap', pageIndex);
          const start = pageIndex * this.rows;
          const end = start + this.rows;
          console.log('pageIndex', pageIndex);
          let pageStocks: { symbol: string; description: string; sector: string; subIndustry: string }[];
          if (this.isSearching && this.searchResults.length > 0) {
            pageStocks = this.searchResults.slice(start, end);
            this.totalRecords = this.searchResults.length;
          } else {
            pageStocks = this.allStocks.slice(start, end);
            this.totalRecords = this.allStocks.length;
          }
          this.loadingStocks.set(true);
          // Use cache for quotes
          const quoteObservables = pageStocks.map(stock => {
            if (this.quoteCache.has(stock.symbol)) {
              return of({
                symbol: stock.symbol,
                description: stock.description,
                sector: stock.sector,
                subIndustry: stock.subIndustry,
                price: this.quoteCache.get(stock.symbol) || 0
              });
            } else {
              return this.finnhub.getQuote(stock.symbol).pipe(
                map(quote => {
                  this.quoteCache.set(stock.symbol, quote.c || 0);
                  return {
                    symbol: stock.symbol,
                    description: stock.description,
                    sector: stock.sector,
                    subIndustry: stock.subIndustry,
                    price: quote.c || 0
                  };
                })
              );
            }
          });
          return forkJoin(quoteObservables);
        })
      )
      .subscribe(stocksWithPrices => {
        console.log('stocksWithPrices', stocksWithPrices);
        const sorted = stocksWithPrices
          .map(stock => ({ ...stock, marketCap: '' }))
          .sort((a, b) => Number(b.price) - Number(a.price));
        this.pagedStocks = sorted;
        this.loadingStocks.set(false);
        this.hasLoadedOnce = true;
        this.cdr.markForCheck();
      });

      this.fetchAndDisplayStocks();
  }

  async loadFavoritesForSummaryCards() {
    try {
      const favorites = await this.superbaseService.getFavorites();
      this.hotTokens = favorites.filter(f => (f.market || '').toUpperCase() === 'S&P 500'.toUpperCase()).slice(0, 3).map(f => ({
        symbol: f.symbol,
        price: `$${f.price}`,
        change: '',
        icon: 'pi pi-star',
      }));
      this.newTokens = favorites.filter(f => (f.market || '').toUpperCase() === 'NASDAQ').slice(0, 3).map(f => ({
        symbol: f.symbol,
        price: `$${f.price}`,
        change: '',
        icon: 'pi pi-star',
      }));
      this.gainers = favorites.filter(f => (f.market || '').toUpperCase() === 'NYSE').slice(0, 3).map(f => ({
        symbol: f.symbol,
        price: `$${f.price}`,
        change: '',
        icon: 'pi pi-star',
      }));
      this.cdr.markForCheck();
    } catch (error) {
      // Optionally handle error
    }
  }

  selectCategory(category: string) {
    this.activeCategory.set(category);
    this.fetchAndDisplayStocks();
    if (this.router.url !== '/overview') {
      this.router.navigate(['/overview']);
    }
  }

  fetchAndDisplayStocks() {
    this.loadingStocks.set(true);
    this.cdr.markForCheck();
    let stockList$: Observable<{ symbol: string; description: string; sector: string; subIndustry: string }[]>;
    if (this.activeCategory() === 'S&P 500') {
      stockList$ = this.http.get<any[]>('assets/constituents.json').pipe(
        map(list => {
          const stocks = list.map(s => ({
            symbol: s.Symbol,
            description: s.Security,
            sector: s["GICS Sector"] || '',
            subIndustry: s["GICS Sub-Industry"] || ''
          }));
          this.sp500Symbols = new Set(stocks.map(s => s.symbol));
          return stocks;
        })
      );
      this.nasdaqOnly.set(false); // Hide filter when not on NASDAQ
      this.nyseOnly.set(false);   // Hide filter when not on NYSE
    } else if (this.activeCategory() === 'NASDAQ') {
      stockList$ = this.http.get<any[]>('assets/nasdaq_constituents.json').pipe(
        map(list => list.map(s => ({
          symbol: s.symbol,
          description: s.security,
          sector: s.GICS_sector || '',
          subIndustry: s.GICS_sub_industry || ''
        })))
      );
    } else if (this.activeCategory() === 'NYSE') {
      stockList$ = this.http.get<any[]>('assets/nyse_companies.json').pipe(
        map(list => list.map(s => ({
          symbol: s.symbol,
          description: s.security,
          sector: s.GICS_sector || '',
          subIndustry: s.GICS_sub_industry || ''
        })))
      );
    } else {
      stockList$ = of([]);
    }

    stockList$.subscribe(stocks => {
      // If NASDAQ only filter is on, filter out S&P 500 symbols
      let filtered = stocks;
      if (this.activeCategory() === 'NASDAQ' && this.nasdaqOnly()) {
        filtered = stocks.filter(s => !this.sp500Symbols.has(s.symbol));
      }
      if (this.activeCategory() === 'NYSE' && this.nyseOnly()) {
        filtered = stocks.filter(s => !this.sp500Symbols.has(s.symbol));
      }
      this.allStocks = filtered;
      this.totalRecords = filtered.length;
      this.hasLoadedOnce = false;
      this.loadingStocks.set(false);
      this.cdr.markForCheck();
      if (this.dt) {
        this.dt.reset(); // triggers onLazyLoad for the first page
      }
    });
  }

  loadPage(pageIndex: number) {
    console.log('loadPageMethod', pageIndex);
    this.pageLoad$.next(pageIndex);
  }

  onLazyLoad(event: any) {
    console.log('onLazyLoad', event);
    this.rows = event.rows;
    const pageIndex = event.first / event.rows;
    this.loadPage(pageIndex);
  }

  toggleNasdaqOnly() {
    this.nasdaqOnly.set(!this.nasdaqOnly());
    this.fetchAndDisplayStocks();
  }

  toggleNyseOnly() {
    this.nyseOnly.set(!this.nyseOnly());
    this.fetchAndDisplayStocks();
  }

  onSearchChange() {
    this.searchInput$.next(this.searchTerm());
  }

  applySearch() {
    // After price fetch, just show the stocks for the current page
    // this.filteredStocks.set(this.stocks()); // This line is removed
  }

  async addToFavorites(stock: { symbol: string; description: string; price: number }) {
    const market = this.activeCategory();
    try {
      await this.superbaseService.addFavorite(
        stock.symbol,
        stock.description,
        stock.price,
        market
      );
      await this.loadFavoritesForSummaryCards();
      this.showSuccessSnackbar('Added to favorites!');
    } catch (error: any) {
      this.showSuccessSnackbar('Failed to add to favorites: ' + (error.message || error));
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
    this.cdr.markForCheck();
  }

  goToFavorites(market: string) {
    this.router.navigate(['/favorites'], { queryParams: { market } });
  }
} 