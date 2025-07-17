import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
  OnInit,
  ViewChild,
  ChangeDetectorRef,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import { CommonModule, NgClass, NgFor, NgIf } from '@angular/common'; // Import CommonModule
import { TableModule } from 'primeng/table';
import { FinnhubService } from './services/finnhub.service';
import { forkJoin, of, Subject } from 'rxjs';
import { map, debounceTime, switchMap, finalize, catchError } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SuperbaseService } from './services/superbase.service';
import { Table } from 'primeng/table';
import { trigger, transition, style, animate } from '@angular/animations';
import { StockTableComponent } from './stock-table.component';

interface Token {
  symbol: string;
  name: string;
  price: string;
  change: string;
  volume: string;
  marketCap: string;
  icon: string;
}

// Define the Stock interface for clarity and type safety
interface Stock {
  symbol: string;
  description: string;
  sector: string;
  subIndustry: string;
  price: number; // Price should be a number for sorting/calculations
  marketCap: string; // Keep as string if it's formatted text
  change?: string; // percent change as string, e.g. '+1.23%'
  changeUp?: boolean; // true if price went up, false if down, undefined if unchanged
}

@Component({
  selector: 'app-overview-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  // CommonModule is essential here for pipes like 'number'
  imports: [CommonModule, NgClass, NgFor, NgIf, TableModule, FormsModule, StockTableComponent],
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
    <div *ngIf="showBanner()" class=" bg-red-600 text-white p-4 text-center z-50 shadow-lg">
      <div class="flex items-center justify-center gap-2">
        <i class="pi pi-exclamation-triangle"></i>
        <span>{{ bannerMessage() }} Try again in {{ bannerCountdown() }} seconds.</span>
      </div>
    </div>
    <main class="min-h-screen bg-[#181A20] px-4 py-8" [class.pt-20]="showBanner()">
      <div class="flex gap-8 text-2xl font-bold mb-8">
        <button *ngFor="let tab of tabs; let i = index" (click)="navigateToTab(tab)" [ngClass]="activeTab() === i ? 'text-yellow-400 border-b-2 border-yellow-400' : 'text-gray-400'" class="focus:outline-none pb-2">{{tab.title}}</button>
      </div>
      <ng-container *ngIf="activeTab() === 0">
        <div  class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div *ngIf="sp500Favorites.length > 0" class="bg-[#181A20] rounded-2xl border border-[#393B41] shadow p-5 flex flex-col gap-1 min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
            <div class="flex justify-between items-center mb-1 w-full">
              <span class="font-semibold text-white text-lg">Favorite S&amp;P 500 stocks</span>
              <a (click)="goToFavorites('S&P 500')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
            </div>
            <div *ngFor="let t of hotTokens" class="flex justify-between items-center py-1 w-full">
              <span class="font-bold text-white text-lg">{{t.symbol}}</span>
              <span class="font-bold text-white text-lg">{{t.price}}</span>
            </div>
          </div>
          <div *ngIf="nasdaqFavorites.length > 0" class="bg-[#181A20] rounded-2xl border border-[#393B41] p-4 flex flex-col gap-1 min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
            <div class="flex justify-between items-center mb-1 w-full">
              <span class="font-semibold text-white">Favorite NASDAQ stocks</span>
              <a (click)="goToFavorites('NASDAQ')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
            </div>
            <div *ngFor="let t of newTokens" class="flex justify-between items-center py-1 w-full">
              <span class="font-bold text-white text-lg">{{t.symbol}}</span>
              <span class="font-bold text-white text-lg">{{t.price}}</span>
            </div>
          </div>
          <div *ngIf="nyseFavorites.length > 0" class="bg-[#181A20] p-4 flex flex-col gap-1 rounded-2xl border border-[#393B41] min-w-[440px] max-w-[440px] min-h-[76px] mx-auto">
            <div class="flex justify-between items-center mb-1 w-full">
              <span class="font-semibold text-white">Favorite NYSE stocks</span>
              <a (click)="goToFavorites('NYSE')" class="text-sm text-white font-semibold hover:underline cursor-pointer">More &gt;</a>
            </div>
            <div *ngFor="let t of gainers" class="flex justify-between items-center py-1 w-full">
              <span class="font-bold text-white text-lg">{{t.symbol}}</span>
              <span class="font-bold text-white text-lg">{{t.price}}</span>
            </div>
          </div>
        </div>
        <div class="flex gap-6 text-lg font-medium mb-4">
          <button *ngFor="let cat of categories" (click)="selectCategory(cat)" [ngClass]="activeCategory() === cat ? 'text-yellow-400 border-b-2 border-yellow-400' : 'text-gray-400'" class="pb-2 focus:outline-none">{{cat}}</button>
        </div>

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

        <div *ngIf="activeCategory() === 'NASDAQ'" class="mb-4 flex items-center gap-2">
          <input type="checkbox" id="nasdaqOnly" [checked]="nasdaqOnly()" (change)="toggleNasdaqOnly()" class="accent-yellow-400">
          <label for="nasdaqOnly" class="text-gray-300 text-sm cursor-pointer">Show only NASDAQ companies <span class="font-semibold">not</span> in S&amp;P 500</label>
        </div>
        <div *ngIf="activeCategory() === 'NYSE'" class="mb-4 flex items-center gap-2">
          <input type="checkbox" id="nyseOnly" [checked]="nyseOnly()" (change)="toggleNyseOnly()" class="accent-yellow-400">
          <label for="nyseOnly" class="text-gray-300 text-sm cursor-pointer">Show only NYSE companies <span class="font-semibold">not</span> in S&amp;P 500</label>
        </div>

        <div *ngIf="loadingStocks()" class="flex justify-center items-center py-12">
          <div class="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
        </div>

        <ng-container *ngIf="!loadingStocks() && (!isSearching || pagedStocks.length > 0)">
          <app-stock-table
            [pagedStocks]="pagedStocks"
            [loading]="loadingStocks()"
            [hasLoadedOnce]="hasLoadedOnce"
            [actionLabel]="'pi pi-star'"
            [currentPage]="currentPage"
            [totalPages]="totalPages"
            [paginationRange]="paginationRange"
            [market]="activeCategory()"
            (action)="addToFavorites($event)"
            (pageChange)="goToPage($event)"
          ></app-stock-table>
        </ng-container>

        <div *ngIf="!loadingStocks() && isSearching && pagedStocks.length === 0" class="flex flex-col items-center justify-center py-12 text-gray-400">
          <div class="text-lg font-semibold mb-2">No stocks found for your search.</div>
          <div class="text-sm">Try a different symbol or company name.</div>
        </div>

        <div *ngIf="!loadingStocks() && pagedStocks.length === 0 && hasLoadedOnce" class="text-center text-gray-400 py-12">
          No stocks found.
        </div>
      </ng-container>
      <ng-container *ngIf="activeTab() === 1">
        <div class="flex gap-6 text-lg font-medium mb-4">
          <button *ngFor="let cat of categories" (click)="selectFavoritesCategory(cat)" [ngClass]="activeCategory() === cat ? 'text-yellow-400 border-b-2 border-yellow-400' : 'text-gray-400'" class="pb-2 focus:outline-none">{{cat}}</button>
        </div>
        <div class="flex items-center mb-6" style="width:235px;">
          <input
            type="text"
            [ngModel]="favoritesSearchTerm()"
            (ngModelChange)="onFavoritesSearchChange($event)"
            placeholder="Search Stock Name"
            style="padding: 0px; padding-left: 10px;"
            class="pl-10 pr-4 h-10 w-[235px] rounded-lg bg-[#23262F] text-gray-300 border border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 placeholder-gray-400 text-base"
          />
        </div>
        <app-stock-table
          [pagedStocks]="pagedFavorites"
          [loading]="favoritesLoading()"
          [hasLoadedOnce]="favoritesHasLoadedOnce"
          [actionLabel]="'pi pi-trash'"
          [currentPage]="currentPage"
          [totalPages]="totalPages"
          [paginationRange]="paginationRange"
          [market]="activeCategory()"
          (action)="removeFromFavorites($event)"
          (pageChange)="goToPage($event)"
        ></app-stock-table>
      </ng-container>
      <ng-container *ngIf="activeTab() === 2">
        <div class="bg-[#23262F] rounded-xl p-8 text-white text-center text-2xl">AI Analysis coming soon...</div>
      </ng-container>
        <div *ngIf="showSnackbar" @fadeInOut [ngClass]="snackbarType === 'error' ? 'fixed top-6 right-6 bg-red-500 text-white px-6 py-3 rounded shadow-lg transition-opacity duration-300 z-50' : 'fixed top-6 right-6 bg-green-500 text-white px-6 py-3 rounded shadow-lg transition-opacity duration-300 z-50'">
    {{ snackbarMessage }}
      </div>
    </main>
  `,
  styles: [``]
})
export class OverviewPageComponent implements OnInit, AfterViewInit, OnDestroy {
  navigateToTab(tab: { title: string; route: string }) {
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

  // Consider making these reactive if their content changes often
  hotTokens: { symbol: string; price: string; change: string; icon: string }[] = [];
  newTokens: { symbol: string; price: string; change: string; icon: string }[] = [];
  gainers: { symbol: string; price: string; change: string; icon: string }[] = [];


  // Remove PrimeNG table and lazy loading logic
  currentPage: number = 0;
  rowsPerPage: number = 10;

  get pagedStocks(): Stock[] {
    const source = this.isSearching ? this.searchResults : this.allStocks;
    const start = this.currentPage * this.rowsPerPage;
    return source.slice(start, start + this.rowsPerPage);
  }

  get totalPages(): number {
    const source = this.isSearching ? this.searchResults : this.allStocks;
    return Math.ceil(source.length / this.rowsPerPage);
  }

  goToPage(page: number) {
    if (page < 0 || page >= this.totalPages) return;
    this.loadingStocks.set(true); // Show loader immediately
    this.loadPage(page, true); // Fetch prices for the new page
    // Do not update currentPage here
    this.cdr.markForCheck();
  }

  // Remove all dt, onLazyLoad, and PrimeNG table logic from the template
  searchResults: Stock[] = [];
  isSearching = false;

  private finnhub = inject(FinnhubService);
  private http = inject(HttpClient);
  // Important: For production, move API keys to environment variables.
  // private apiKey = environment.finnhubApiKey;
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
  private searchInput$ = new Subject<string>(); // Keep as private

  // Explicitly type pagedStocks as an array of Stock
  allStocks: Stock[] = [];

  loadingStocks = signal(false);
  hasLoadedOnce = false; // Indicates if data has been fetched at least once
  snackbarMessage = '';
  showSnackbar = false;
  snackbarType: 'success' | 'error' = 'success';
  
  // Banner for API limit errors
  showBanner = signal(false);
  bannerMessage = signal('');
  bannerCountdown = signal(60);
  private bannerInterval: any;

  private pageLoad$ = new Subject<{ pageIndex: number, forceRefresh: boolean }>(); // Subject to trigger page loads
  private quoteCache = new Map<string, number>();

  // Helper to ensure searchResults are always Stock[]
  private mapToStockArray(arr: any[]): Stock[] {
    return arr.map(s => ({
      symbol: s.symbol,
      description: s.description,
      sector: s.sector || '',
      subIndustry: s.subIndustry || '',
      price: typeof s.price === 'number' ? s.price : 0,
      marketCap: typeof s.marketCap === 'string' && s.marketCap ? s.marketCap : (s.market || '')
    }));
  }

  // --- FAVORITES LOGIC ---
  allFavorites: Stock[] = []; // Typed for consistency
  pagedFavorites: Stock[] = [];
  favoritesTotalRecords = 0;
  favoritesHasLoadedOnce = false;
  favoritesLoading = signal(false);
  favoritesSearchTerm = signal('');
  sp500Favorites: Stock[] = [];
  nasdaqFavorites: Stock[] = [];
  nyseFavorites: Stock[] = [];

  async fetchFavorites() {
    this.favoritesLoading.set(true);
    try {
      const favorites = await this.superbaseService.getFavorites();
      // Ensure favorites are typed correctly if needed, or map them to the Stock interface
      this.allFavorites = this.mapToStockArray(favorites);
      this.filterFavoritesByCategory();
      this.groupFavoritesForSummary();
      this.favoritesHasLoadedOnce = true;
    } catch (error) {
      console.error('Error fetching favorites:', error);
      // Handle error gracefully, e.g., show an error message
    } finally {
      this.favoritesLoading.set(false);
      this.cdr.markForCheck(); // Trigger change detection
    }
  }

  filterFavoritesByCategory() {
    const allFavs = this.mapToStockArray(this.allFavorites);
    const filtered = allFavs.filter(f => (f.marketCap || '').toUpperCase() === this.activeCategory().toUpperCase()); // Assuming marketCap stores the market
    this.favoritesTotalRecords = filtered.length;
    this.pagedFavorites = filtered.slice(0, this.rowsPerPage); // Slice based on rowsPerPage

    // Fetch latest price and percent change for each favorite from Finnhub
    if (this.pagedFavorites.length > 0) {
      this.favoritesLoading.set(true);
      const finnhub = this.finnhub;
      const cdr = this.cdr;
      const quoteObservables = this.pagedFavorites.map(stock =>
        finnhub.getQuote(stock.symbol).pipe(
          map(quote => {
            const price = quote.c;
            const change = quote.dp;
            const rawChange = quote.d;
            const changeStr = (change > 0 ? '+' : '') + (change ? change.toFixed(2) : '0.00') + '%';
            let changeUp: boolean | undefined = undefined;
            if (rawChange > 0) changeUp = true;
            else if (rawChange < 0) changeUp = false;
            return { symbol: stock.symbol, price, change: changeStr, changeUp };
          }),
          catchError((error) => {
            if (error.status === 429) {
              this.showApiLimitBanner();
            }
            // Return default values on error
            return of({ symbol: stock.symbol, price: 0, change: '0.00%', changeUp: undefined });
          })
        )
      );
      forkJoin(quoteObservables).subscribe(results => {
        results.forEach(res => {
          const idx = this.pagedFavorites.findIndex(s => s.symbol === res.symbol);
          if (idx !== -1) {
            this.pagedFavorites[idx].price = res.price;
            this.pagedFavorites[idx].change = res.change;
            this.pagedFavorites[idx].changeUp = res.changeUp;
          }
        });
        this.favoritesLoading.set(false);
        cdr.markForCheck();
      }, () => {
        this.favoritesLoading.set(false);
        cdr.markForCheck();
      });
    }
  }

  groupFavoritesForSummary() {
    const allFavs = this.mapToStockArray(this.allFavorites);
    this.sp500Favorites = allFavs.filter(f => (f.marketCap || '').toUpperCase() === 'S&P 500');
    this.nasdaqFavorites = allFavs.filter(f => (f.marketCap || '').toUpperCase() === 'NASDAQ');
    this.nyseFavorites = allFavs.filter(f => (f.marketCap || '').toUpperCase() === 'NYSE');
  }

  selectFavoritesCategory(category: string) {
    this.activeCategory.set(category);
    this.filterFavoritesByCategory();
    this.cdr.markForCheck(); // Trigger change detection
  }

  onFavoritesSearchChange(term: string) {
    this.favoritesSearchTerm.set(term);
    const allFavs = this.mapToStockArray(this.allFavorites);
    const filtered = allFavs.filter(f =>
      (f.marketCap || '').toUpperCase() === this.activeCategory().toUpperCase() &&
      (f.symbol.toLowerCase().includes(term.toLowerCase()) || f.description.toLowerCase().includes(term.toLowerCase()))
    );
    this.favoritesTotalRecords = filtered.length;
    this.pagedFavorites = filtered.slice(0, this.rowsPerPage); // Slice based on rowsPerPage
    this.cdr.markForCheck(); // Trigger change detection
  }

  onFavoritesLazyLoad(event: any) {
    const pageIndex = event.first / event.rows;
    const allFavs = this.mapToStockArray(this.allFavorites);
    const filtered = allFavs.filter(f => (f.marketCap || '').toUpperCase() === this.activeCategory().toUpperCase());
    this.pagedFavorites = filtered.slice(pageIndex * this.rowsPerPage, (pageIndex + 1) * this.rowsPerPage);
    this.cdr.markForCheck(); // Trigger change detection
  }

  async removeFromFavorites(stock: Stock) {
    try {
      // Assuming market is stored in stock.marketCap for favorites
      await this.superbaseService.removeFavorite(stock.symbol, stock.marketCap);
      await this.fetchFavorites();
      this.showSuccessSnackbar('Removed from favorites!');
    } catch (error: any) {
      this.showSuccessSnackbar('Failed to remove from favorites: ' + (error.message || error));
      console.error('Error removing favorite:', error);
    }
  }

  async ngOnInit() {
    // Set active tab based on route
    this.route.url.subscribe(urlSegments => {
      const path = '/' + (urlSegments[0]?.path || 'overview');
      const tabIdx = this.tabs.findIndex(t => t.route === path);
      this.activeTab.set(tabIdx === -1 ? 0 : tabIdx);
      this.cdr.markForCheck(); // Mark for check when tab changes
    });

    // Redirect to login if not authenticated
    const { data } = await this.superbaseService.supabase.auth.getUser();
    if (!data.user) {
      this.router.navigate(['/login']);
      return;
    }
    console.log('ngOnInitCalled');

    // Setup the pageLoad$ subscription once in ngOnInit
    this.pageLoad$
      .pipe(
        debounceTime(50), // Small debounce to handle rapid page clicks if any
        switchMap(({ pageIndex, forceRefresh }) => {
          console.log('switchMap triggered for pageIndex:', pageIndex, 'forceRefresh:', forceRefresh);

          // Determine the source of stocks (allStocks or searchResults)
          let sourceStocks: Stock[];
          if (this.isSearching && this.searchResults.length > 0) {
            sourceStocks = this.mapToStockArray(this.searchResults);
          } else {
            sourceStocks = this.allStocks;
          }

          // Slice the relevant portion for the current page
          const start = pageIndex * this.rowsPerPage;
          const end = Math.min(start + this.rowsPerPage, sourceStocks.length); // Ensure 'end' doesn't exceed array length
          const pageStocksToFetch = sourceStocks.slice(start, end);

          this.loadingStocks.set(true); // Set loading state
          this.cdr.markForCheck(); // Trigger change detection for loading spinner

          const quoteObservables = pageStocksToFetch.map(stock => {
            if (this.quoteCache.has(stock.symbol) && !forceRefresh) { // Use cache unless force refreshing
              return of({
                symbol: stock.symbol,
                description: stock.description,
                sector: stock.sector,
                subIndustry: stock.subIndustry,
                price: this.quoteCache.get(stock.symbol) || 0,
                marketCap: '', // Placeholder
                change: '', // Placeholder
                changeUp: undefined // Placeholder
              });
            } else {
              return this.finnhub.getQuote(stock.symbol).pipe(
                map(quote => {
                  this.quoteCache.set(stock.symbol, quote.c || 0);
                  let change = quote.dp;
                  let rawChange = quote.d;
                  let changeStr = (change > 0 ? '+' : '') + (change ? change.toFixed(2) : '0.00') + '%';
                  let changeUp: boolean | undefined = undefined;
                  if (rawChange > 0) changeUp = true;
                  else if (rawChange < 0) changeUp = false;
                  return {
                    symbol: stock.symbol,
                    description: stock.description,
                    sector: stock.sector,
                    subIndustry: stock.subIndustry,
                    price: quote.c || 0,
                    marketCap: '', // Placeholder
                    change: changeStr,
                    changeUp: changeUp
                  };
                }),
                catchError(error => {
                  if (error.status === 429) {
                    this.showApiLimitBanner();
                  }
                  console.error(`Error fetching quote for ${stock.symbol}:`, error);
                  return of({
                    symbol: stock.symbol,
                    description: stock.description,
                    sector: stock.sector,
                    subIndustry: stock.subIndustry,
                    price: 0,
                    marketCap: '',
                    change: '0.00%',
                    changeUp: undefined
                  });
                })
              );
            }
          });

          // Ensure forkJoin handles empty arrays to prevent hanging
          const result$ = quoteObservables.length > 0
            ? forkJoin(quoteObservables).pipe(map(stocksWithPrices => ({ stocksWithPrices, pageIndex })))
            : of({ stocksWithPrices: [] as Stock[], pageIndex });
            return result$;
        })
      )
      .subscribe({
        next: ({ stocksWithPrices, pageIndex }: { stocksWithPrices: Stock[]; pageIndex: number }) => {
          // Update the prices in the underlying array so the table displays them
          const source = this.isSearching ? this.searchResults : this.allStocks;
          (stocksWithPrices as Stock[]).forEach((updated: Stock) => {
            const idx = source.findIndex(s => s.symbol === updated.symbol);
            if (idx !== -1) {
              source[idx].price = updated.price;
              // Set change and changeUp if available
              if (typeof updated.change !== 'undefined') source[idx].change = updated.change;
              if (typeof updated.changeUp !== 'undefined') source[idx].changeUp = updated.changeUp;
            }
          });
          this.currentPage = pageIndex; // Update currentPage only after prices are fetched
          this.hasLoadedOnce = true;
          this.loadingStocks.set(false);
          this.cdr.markForCheck();
        },
        error: () => {
          this.loadingStocks.set(false);
          this.hasLoadedOnce = true;
          this.cdr.markForCheck();
        }
      });

    // Initialize search input subject
    this.searchInput$.pipe(debounceTime(500)).subscribe(term => {
      const lowerTerm = term.toLowerCase();
      if (!lowerTerm) {
        this.isSearching = false;
        this.searchResults = [];
        this.fetchAndDisplayStocks(); // Reload current category's stocks
        return;
      }
      this.isSearching = true;
      // Filter from the entire allStocks list for search results
      this.searchResults = this.mapToStockArray(this.allStocks.filter(stock =>
        stock.symbol.toLowerCase().includes(lowerTerm) ||
        stock.description.toLowerCase().includes(lowerTerm)
      ));
      // Reset PrimeNG table to first page after search
      this.currentPage = 0; // Reset paginator to first page
      this.cdr.markForCheck();
      this.loadPage(0, true); // Load the first page of search results, force refresh quotes
    });

    // Initial data fetch and display for the 'Overview' tab
    this.fetchAndDisplayStocks();
    await this.loadFavoritesForSummaryCards();
    await this.fetchFavorites(); // For favorites tab
  }

  // ngAfterViewInit is called after the component's view and child views are initialized.
  // This is where @ViewChild properties are guaranteed to be available.
  ngAfterViewInit() {
    // If you need to manipulate the PrimeNG table immediately after it's rendered,
    // this is the place. For lazy loading, `onLazyLoad` usually handles initial data.
    // However, if dt.reset() helps, it's safer here than in ngOnInit.
    // this.cdr.detectChanges(); // Ensures view is stable before dt is accessed if needed
    // if (this.dt) {
    //   this.dt.reset(); // This triggers onLazyLoad for the first page
    // }
  }

  async loadFavoritesForSummaryCards() {
    try {
      const favorites = await this.superbaseService.getFavorites();

      // Helper to fetch price for a favorite
      const getPriceToken = async (f: any) => {
        try {
          const quote = await this.finnhub.getQuote(f.symbol).toPromise();
          return {
            symbol: f.symbol,
            price: quote && quote.c ? `$${quote.c.toFixed(2)}` : 'N/A',
            change: '', // Required by type, but not used
            icon: 'pi pi-star', // Default icon
          };
        } catch (error: any) {
          if (error.status === 429) {
            this.showApiLimitBanner();
          }
          return {
            symbol: f.symbol,
            price: 'N/A',
            change: '',
            icon: 'pi pi-star',
          };
        }
      };

      // For each category, filter, take up to 3, and fetch prices
      const sp500Favs = favorites.filter((f: any) => (f.market || '').toUpperCase() === 'S&P 500').slice(0, 3);
      const nasdaqFavs = favorites.filter((f: any) => (f.market || '').toUpperCase() === 'NASDAQ').slice(0, 3);
      const nyseFavs = favorites.filter((f: any) => (f.market || '').toUpperCase() === 'NYSE').slice(0, 3);

      this.hotTokens = await Promise.all(sp500Favs.map(getPriceToken));
      this.newTokens = await Promise.all(nasdaqFavs.map(getPriceToken));
      this.gainers = await Promise.all(nyseFavs.map(getPriceToken));

      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error loading favorites for summary cards:', error);
      // Optionally show a user-friendly error message
    }
  }

  selectCategory(category: string) {
    this.activeCategory.set(category);
    // When category changes, reset search and filters
    this.searchTerm.set('');
    this.isSearching = false;
    this.searchResults = [];
    this.nasdaqOnly.set(false);
    this.nyseOnly.set(false);

    this.fetchAndDisplayStocks();
    if (this.router.url !== '/overview') {
      this.router.navigate(['/overview']);
    }
  }

  fetchAndDisplayStocks() {
    this.loadingStocks.set(true);
    this.cdr.markForCheck(); // Show spinner immediately

    let stockList$: Observable<any[]>;
    if (this.activeCategory() === 'S&P 500') {
      stockList$ = this.http.get<any[]>('assets/constituents.json').pipe(
        map(list => {
          const stocks = list.map(s => ({
            symbol: s.Symbol,
            description: s.Security,
            sector: s["GICS Sector"] || '',
            subIndustry: s["GICS Sub-Industry"] || '',
            price: 0,
            marketCap: ''
          }));
          this.sp500Symbols = new Set(stocks.map(s => s.symbol));
          return stocks;
        })
      );
    } else if (this.activeCategory() === 'NASDAQ') {
      stockList$ = this.http.get<any[]>('assets/nasdaq_constituents.json').pipe(
        map(list => list.map(s => ({
          symbol: s.symbol,
          description: s.security,
          sector: s.GICS_sector || '',
          subIndustry: s.GICS_sub_industry || '',
          price: 0,
          marketCap: ''
        })))
      );
    } else if (this.activeCategory() === 'NYSE') {
      stockList$ = this.http.get<any[]>('assets/nyse_companies.json').pipe(
        map(list => list.map(s => ({
          symbol: s.symbol,
          description: s.security,
          sector: s.GICS_sector || '',
          subIndustry: s.GICS_sub_industry || '',
          price: 0,
          marketCap: ''
        })))
      );
    } else {
      stockList$ = of([]);
    }

    stockList$.subscribe(stocks => {
      // Apply filters specific to NASDAQ/NYSE before setting allStocks
      let filtered = stocks;
      if (this.activeCategory() === 'NASDAQ' && this.nasdaqOnly()) {
        filtered = stocks.filter(s => !this.sp500Symbols.has(s.symbol));
      }
      if (this.activeCategory() === 'NYSE' && this.nyseOnly()) {
        filtered = stocks.filter(s => !this.sp500Symbols.has(s.symbol));
      }

      // Always map to Stock[]
      this.allStocks = this.mapToStockArray(filtered);
      this.hasLoadedOnce = false; // Reset hasLoadedOnce until data is actually displayed
      this.quoteCache.clear(); // Clear cache when changing categories/filters
      this.currentPage = 0; // Reset paginator to first page
      this.cdr.markForCheck();
      this.loadPage(0, true);
    }, error => {
      console.error('Error fetching stock list:', error);
      this.loadingStocks.set(false);
      this.hasLoadedOnce = true; // Mark as loaded even if there was an error
      this.allStocks = [] as Stock[];
      this.cdr.markForCheck();
    });
  }

  // Added forceRefresh parameter to allow explicit quote refetching
  loadPage(pageIndex: number, forceRefresh: boolean = false) {
    console.log('loadPage called with pageIndex:', pageIndex, 'forceRefresh:', forceRefresh);
    this.pageLoad$.next({ pageIndex, forceRefresh });
  }

  onSearchChange() {
    this.searchInput$.next(this.searchTerm());
  }

  async addToFavorites(stock: Stock) {
    const market = this.activeCategory();
    
    // Check if stock is already in favorites
    const isAlreadyFavorite = this.allFavorites.some(fav => 
      fav.symbol === stock.symbol && 
      (fav.marketCap || '').toUpperCase() === market.toUpperCase()
    );
    
    if (isAlreadyFavorite) {
      this.showErrorSnackbar('Stock is already in favorites!');
      return;
    }
    
    try {
      if (market === 'S&P 500') {
        await this.superbaseService.addFavorite(
          stock.symbol,
          stock.description,
          market,
          stock.sector,
          stock.subIndustry
        );
      } else {
        await this.superbaseService.addFavorite(
          stock.symbol,
          stock.description,
          market
        );
      }
      await this.loadFavoritesForSummaryCards();
      await this.fetchFavorites(); // Update allFavorites array for duplicate checking
      this.showSuccessSnackbar('Added to favorites!');
    } catch (error: any) {
      this.showSuccessSnackbar('Failed to add to favorites: ' + (error.message || error));
      console.error('Error adding to favorites:', error);
    }
  }

  showSuccessSnackbar(message: string) {
    this.snackbarMessage = message;
    this.snackbarType = 'success';
    this.showSnackbar = true;
    setTimeout(() => {
      this.showSnackbar = false;
      this.snackbarMessage = '';
      this.cdr.markForCheck();
    }, 3000);
    this.cdr.markForCheck(); // Ensure snackbar visibility change is detected
  }

  showErrorSnackbar(message: string) {
    this.snackbarMessage = message;
    this.snackbarType = 'error';
    this.showSnackbar = true;
    setTimeout(() => {
      this.showSnackbar = false;
      this.snackbarMessage = '';
      this.cdr.markForCheck();
    }, 3000);
    this.cdr.markForCheck(); // Ensure snackbar visibility change is detected
  }

  showApiLimitBanner() {
    this.bannerMessage.set('API rate limit exceeded.');
    this.bannerCountdown.set(60);
    this.showBanner.set(true);
    
    // Clear any existing interval
    if (this.bannerInterval) {
      clearInterval(this.bannerInterval);
    }
    
    // Start countdown
    this.bannerInterval = setInterval(() => {
      const currentCount = this.bannerCountdown();
      if (currentCount <= 1) {
        this.hideBanner();
      } else {
        this.bannerCountdown.set(currentCount - 1);
        this.cdr.markForCheck();
      }
    }, 1000);
    
    this.cdr.markForCheck();
  }

  hideBanner() {
    this.showBanner.set(false);
    this.bannerMessage.set('');
    if (this.bannerInterval) {
      clearInterval(this.bannerInterval);
      this.bannerInterval = null;
    }
    this.cdr.markForCheck();
  }

  goToFavorites(market: string) {
    this.router.navigate(['/favorites'], { queryParams: { market } });
  }

  toggleNasdaqOnly() {
    this.nasdaqOnly.set(!this.nasdaqOnly());
    this.fetchAndDisplayStocks();
  }

  toggleNyseOnly() {
    this.nyseOnly.set(!this.nyseOnly());
    this.fetchAndDisplayStocks();
  }

  // --- Pagination Range Helper ---
  get paginationRange(): (number | string)[] {
    const total = this.totalPages;
    const current = this.currentPage;
    const delta = 2; // how many pages to show around current
    const range: (number | string)[] = [];
    const left = Math.max(1, current + 1 - delta);
    const right = Math.min(total, current + 1 + delta);

    let l: number | undefined;
    for (let i = 1; i <= total; i++) {
      if (i === 1 || i === total || (i >= left && i <= right)) {
        range.push(i);
      } else if (l !== undefined && i - l > 1) {
        range.push('...');
      }
      l = i;
    }
    return range;
  }

  isNumber(x: any): x is number {
    return typeof x === 'number';
  }

  ngOnDestroy() {
    // Clean up the banner interval
    if (this.bannerInterval) {
      clearInterval(this.bannerInterval);
    }
  }
}