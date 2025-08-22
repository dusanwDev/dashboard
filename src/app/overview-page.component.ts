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
import { CommonModule, NgClass, NgFor, NgIf } from '@angular/common'; 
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
import { ApiLimitBannerComponent } from './api-limit-banner.component';
import { FavoritesSummaryComponent } from './favorites-summary.component';

interface Token {
  symbol: string;
  name: string;
  price: string;
  change: string;
  volume: string;
  marketCap: string;
  icon: string;
}


interface Stock {
  symbol: string;
  description: string;
  sector: string;
  subIndustry: string;
  price: number; 
  marketCap: string; 
  change?: string; 
  changeUp?: boolean; 
}

@Component({
  selector: 'app-overview-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  
  imports: [CommonModule, NgClass, NgFor, NgIf, TableModule, FormsModule, StockTableComponent, ApiLimitBannerComponent, FavoritesSummaryComponent],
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
    <app-api-limit-banner 
      [show]="showBanner()" 
      [message]="bannerMessage()"
      (onHide)="onBannerHide()">
    </app-api-limit-banner>
    <main class="min-h-screen bg-[#181A20] px-4 py-8" >
      <div class="flex gap-8 text-2xl font-bold mb-8">
        <button *ngFor="let tab of tabs; let i = index" (click)="navigateToTab(tab)" [ngClass]="activeTab() === i ? 'text-yellow-400 border-b-2 border-yellow-400' : 'text-gray-400'" class="focus:outline-none pb-2">{{tab.title}}</button>
      </div>
      <ng-container *ngIf="activeTab() === 0">
        <app-favorites-summary
          [sp500Favorites]="sp500Favorites"
          [nasdaqFavorites]="nasdaqFavorites"
          [nyseFavorites]="nyseFavorites"
          [hotTokens]="hotTokens"
          [newTokens]="newTokens"
          [gainers]="gainers"
          (goToFavorites)="goToFavorites($event)">
        </app-favorites-summary>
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

  
  hotTokens: { symbol: string; price: string; change: string; icon: string }[] = [];
  newTokens: { symbol: string; price: string; change: string; icon: string }[] = [];
  gainers: { symbol: string; price: string; change: string; icon: string }[] = [];


  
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
    this.loadingStocks.set(true); 
    this.loadPage(page, true); 
    
    this.cdr.markForCheck();
  }

  
  searchResults: Stock[] = [];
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
  private searchInput$ = new Subject<string>(); 

  
  allStocks: Stock[] = [];

  loadingStocks = signal(false);
  hasLoadedOnce = false; 
  snackbarMessage = '';
  showSnackbar = false;
  snackbarType: 'success' | 'error' = 'success';
  
  
  showBanner = signal(false);
  bannerMessage = signal('');
  @ViewChild(ApiLimitBannerComponent) bannerComponent?: ApiLimitBannerComponent;

  private pageLoad$ = new Subject<{ pageIndex: number, forceRefresh: boolean }>(); 
  private quoteCache = new Map<string, number>();

  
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

  
  allFavorites: Stock[] = []; 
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
      
      this.allFavorites = this.mapToStockArray(favorites);
      this.filterFavoritesByCategory();
      this.groupFavoritesForSummary();
      this.favoritesHasLoadedOnce = true;
    } catch (error) {
      console.error('Error fetching favorites:', error);
      
    } finally {
      this.favoritesLoading.set(false);
      this.cdr.markForCheck(); 
    }
  }

  filterFavoritesByCategory() {
    const allFavs = this.mapToStockArray(this.allFavorites);
    const filtered = allFavs.filter(f => (f.marketCap || '').toUpperCase() === this.activeCategory().toUpperCase()); 
    this.favoritesTotalRecords = filtered.length;
    this.pagedFavorites = filtered.slice(0, this.rowsPerPage); 

    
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
    this.cdr.markForCheck(); 
  }

  onFavoritesSearchChange(term: string) {
    this.favoritesSearchTerm.set(term);
    const allFavs = this.mapToStockArray(this.allFavorites);
    const filtered = allFavs.filter(f =>
      (f.marketCap || '').toUpperCase() === this.activeCategory().toUpperCase() &&
      (f.symbol.toLowerCase().includes(term.toLowerCase()) || f.description.toLowerCase().includes(term.toLowerCase()))
    );
    this.favoritesTotalRecords = filtered.length;
    this.pagedFavorites = filtered.slice(0, this.rowsPerPage); 
    this.cdr.markForCheck(); 
  }

  onFavoritesLazyLoad(event: any) {
    const pageIndex = event.first / event.rows;
    const allFavs = this.mapToStockArray(this.allFavorites);
    const filtered = allFavs.filter(f => (f.marketCap || '').toUpperCase() === this.activeCategory().toUpperCase());
    this.pagedFavorites = filtered.slice(pageIndex * this.rowsPerPage, (pageIndex + 1) * this.rowsPerPage);
    this.cdr.markForCheck(); 
  }

  async removeFromFavorites(stock: Stock) {
    try {
      
      await this.superbaseService.removeFavorite(stock.symbol, stock.marketCap);
      await this.fetchFavorites();
      this.showSuccessSnackbar('Removed from favorites!');
    } catch (error: any) {
      this.showSuccessSnackbar('Failed to remove from favorites: ' + (error.message || error));
      console.error('Error removing favorite:', error);
    }
  }

  async ngOnInit() {
    
    this.route.url.subscribe(urlSegments => {
      const path = '/' + (urlSegments[0]?.path || 'overview');
      const tabIdx = this.tabs.findIndex(t => t.route === path);
      this.activeTab.set(tabIdx === -1 ? 0 : tabIdx);
      this.cdr.markForCheck(); 
    });

    
    const { data } = await this.superbaseService.supabase.auth.getUser();
    if (!data.user) {
      this.router.navigate(['/login']);
      return;
    }

    
    this.pageLoad$
      .pipe(
        debounceTime(50), 
        switchMap(({ pageIndex, forceRefresh }) => {

          
          let sourceStocks: Stock[];
          if (this.isSearching && this.searchResults.length > 0) {
            sourceStocks = this.mapToStockArray(this.searchResults);
          } else {
            sourceStocks = this.allStocks;
          }

          
          const start = pageIndex * this.rowsPerPage;
          const end = Math.min(start + this.rowsPerPage, sourceStocks.length); 
          const pageStocksToFetch = sourceStocks.slice(start, end);

          this.loadingStocks.set(true); 
          this.cdr.markForCheck(); 

          const quoteObservables = pageStocksToFetch.map(stock => {
            if (this.quoteCache.has(stock.symbol) && !forceRefresh) { 
              return of({
                symbol: stock.symbol,
                description: stock.description,
                sector: stock.sector,
                subIndustry: stock.subIndustry,
                price: this.quoteCache.get(stock.symbol) || 0,
                marketCap: '', 
                change: '', 
                changeUp: undefined 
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
                    marketCap: '', 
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

          
          const result$ = quoteObservables.length > 0
            ? forkJoin(quoteObservables).pipe(map(stocksWithPrices => ({ stocksWithPrices, pageIndex })))
            : of({ stocksWithPrices: [] as Stock[], pageIndex });
            return result$;
        })
      )
      .subscribe({
        next: ({ stocksWithPrices, pageIndex }: { stocksWithPrices: Stock[]; pageIndex: number }) => {
          
          const source = this.isSearching ? this.searchResults : this.allStocks;
          (stocksWithPrices as Stock[]).forEach((updated: Stock) => {
            const idx = source.findIndex(s => s.symbol === updated.symbol);
            if (idx !== -1) {
              source[idx].price = updated.price;
              
              if (typeof updated.change !== 'undefined') source[idx].change = updated.change;
              if (typeof updated.changeUp !== 'undefined') source[idx].changeUp = updated.changeUp;
            }
          });
          this.currentPage = pageIndex; 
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

    
    this.searchInput$.pipe(debounceTime(500)).subscribe(term => {
      const lowerTerm = term.toLowerCase();
      if (!lowerTerm) {
        this.isSearching = false;
        this.searchResults = [];
        this.fetchAndDisplayStocks(); 
        return;
      }
      this.isSearching = true;
      
      this.searchResults = this.mapToStockArray(this.allStocks.filter(stock =>
        stock.symbol.toLowerCase().includes(lowerTerm) ||
        stock.description.toLowerCase().includes(lowerTerm)
      ));
      
      this.currentPage = 0; 
      this.cdr.markForCheck();
      this.loadPage(0, true); 
    });

    
    this.fetchAndDisplayStocks();
    await this.loadFavoritesForSummaryCards();
    await this.fetchFavorites(); 
  }

  
  
  ngAfterViewInit() {
    
    
    
    
    
    
    
  }

  async loadFavoritesForSummaryCards() {
    try {
      const favorites = await this.superbaseService.getFavorites();

      
      const getPriceToken = async (f: any) => {
        try {
          const quote = await this.finnhub.getQuote(f.symbol).toPromise();
          return {
            symbol: f.symbol,
            price: quote && quote.c ? `$${quote.c.toFixed(2)}` : 'N/A',
            change: '', 
            icon: 'pi pi-star', 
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

      
      const sp500Favs = favorites.filter((f: any) => (f.market || '').toUpperCase() === 'S&P 500').slice(0, 3);
      const nasdaqFavs = favorites.filter((f: any) => (f.market || '').toUpperCase() === 'NASDAQ').slice(0, 3);
      const nyseFavs = favorites.filter((f: any) => (f.market || '').toUpperCase() === 'NYSE').slice(0, 3);

      this.hotTokens = await Promise.all(sp500Favs.map(getPriceToken));
      this.newTokens = await Promise.all(nasdaqFavs.map(getPriceToken));
      this.gainers = await Promise.all(nyseFavs.map(getPriceToken));

      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error loading favorites for summary cards:', error);
      
    }
  }

  selectCategory(category: string) {
    this.activeCategory.set(category);
    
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
    this.cdr.markForCheck(); 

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
      
      let filtered = stocks;
      if (this.activeCategory() === 'NASDAQ' && this.nasdaqOnly()) {
        filtered = stocks.filter(s => !this.sp500Symbols.has(s.symbol));
      }
      if (this.activeCategory() === 'NYSE' && this.nyseOnly()) {
        filtered = stocks.filter(s => !this.sp500Symbols.has(s.symbol));
      }

      
      this.allStocks = this.mapToStockArray(filtered);
      this.hasLoadedOnce = false; 
      this.quoteCache.clear(); 
      this.currentPage = 0; 
      this.cdr.markForCheck();
      this.loadPage(0, true);
    }, error => {
      console.error('Error fetching stock list:', error);
      this.loadingStocks.set(false);
      this.hasLoadedOnce = true; 
      this.allStocks = [] as Stock[];
      this.cdr.markForCheck();
    });
  }

  
  loadPage(pageIndex: number, forceRefresh: boolean = false) {
    this.pageLoad$.next({ pageIndex, forceRefresh });
  }

  onSearchChange() {
    this.searchInput$.next(this.searchTerm());
  }

  async addToFavorites(stock: Stock) {
    const market = this.activeCategory();
    
    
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
      await this.fetchFavorites(); 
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
    this.cdr.markForCheck(); 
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
    this.cdr.markForCheck(); 
  }

  showApiLimitBanner() {
    this.bannerMessage.set('API rate limit exceeded.');
    this.showBanner.set(true);
    if (this.bannerComponent) {
      this.bannerComponent.startCountdown(60);
    }
    this.cdr.markForCheck();
  }

  onBannerHide() {
    this.showBanner.set(false);
    this.bannerMessage.set('');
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

  
  get paginationRange(): (number | string)[] {
    const total = this.totalPages;
    const current = this.currentPage;
    const delta = 2; 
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
    
  }
}