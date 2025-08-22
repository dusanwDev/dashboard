import { Component, ChangeDetectionStrategy, signal, inject, OnInit } from '@angular/core';
import { NgClass, NgStyle } from '@angular/common';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { siGoogle } from 'simple-icons/icons';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { FinnhubService } from './services/finnhub.service';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';

interface Stock {
  symbol: string;
  name: string;
  price: string;
  change: string;
  color: string;
  changeUp?: boolean; 
}

interface NewsItem {
  id: number;
  title: string;
  description: string;
  date: string;
  category: string;
}


@Component({
  selector: 'app-landing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, NgClass, NgStyle, RouterLink],
  template: `
    <main class="flex flex-col min-h-screen items-center justify-center px-4 py-8 bg-[#181A20]" tabindex="-1" aria-label="Landing page main content">
      <div class="w-full max-w-7xl flex-1 flex flex-col lg:flex-row gap-12 items-center lg:items-start min-h-screen justify-between">
        
        <section class="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left">
          <h2 class="text-5xl md:text-7xl font-extrabold mb-2 text-yellow-400">278,645,494</h2>
          <h3 class="text-5xl md:text-7xl font-extrabold mb-8 text-white leading-tight">USERS<br />TRUST US</h3>
          
          <!-- Navigation links from header -->
          <div class="flex items-center gap-3 mt-6 flex-col sm:flex-row">
            <a routerLink="/login" class="rounded bg-[#23262F] text-white font-semibold hover:bg-[#23262F]/80 focus:outline-none focus:ring-2 focus:ring-yellow-400 flex items-center justify-center w-40 h-12 sm:w-44 sm:h-12 md:w-[180px] md:h-[50px]" role="button">Log In</a>
            <a routerLink="/signup" class="rounded bg-yellow-400 text-black font-semibold hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-400 flex items-center justify-center w-40 h-12 sm:w-44 sm:h-12 md:w-[180px] md:h-[50px]" role="button">Sign Up</a>
          </div>
          
          <!-- Social Login Options -->


        </section>
        
        <aside class="flex flex-col gap-6 w-full max-w-md" aria-label="Market and news">
          
          <section class="bg-[#23262F] rounded-2xl p-6 shadow flex flex-col gap-2" aria-label="Popular stocks">
            <div class="flex items-center justify-between mb-2">
              <span class="text-lg font-semibold text-white">Popular</span>
              <a (click)="handleViewAllStocks()" class="text-sm text-gray-400 hover:underline cursor-pointer">View All Stocks &gt;</a>
            </div>
            <div *ngIf="loadingStocks()" class="flex justify-center items-center py-4">
              <div class="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
            </div>
            <ul class="divide-y divide-gray-700" *ngIf="!loadingStocks()">
              @for (stock of stocks; track stock.symbol) {
                <li class="flex items-center justify-between py-2">
                  <div class="flex items-center gap-2">
                    <span class="pi pi-circle-on text-xl" [ngStyle]="{ color: stock.color }" aria-hidden="true"></span>
                    <span class="font-bold text-white">{{stock.symbol}}</span>
                    <span class="text-gray-400">{{stock.name}}</span>
                  </div>
                  <div class="flex items-center gap-4">
                    <span class="text-white">{{stock.price}}</span>
                    <span class="font-semibold" [ngClass]="stock.changeUp === true ? 'text-green-400' : stock.changeUp === false ? 'text-red-400' : 'text-gray-400'">{{stock.change}}</span>
                  </div>
                </li>
              }
            </ul>
          </section>
          <section class="bg-[#23262F] rounded-2xl p-6 shadow flex flex-col gap-2" aria-label="Popular news">
            <div class="flex items-center justify-between mb-2">
              <span class="text-lg font-semibold text-white">Popular News</span>
              <a (click)="handleViewAllNews()" class="text-sm text-gray-400 hover:underline cursor-pointer">View All News &gt;</a>
            </div>
            <ul class="divide-y divide-gray-700">
              @for (newsItem of newsItems.slice(0, 5); track newsItem.id) {
                <li class="flex items-center justify-between py-3">
                  <div class="flex items-center gap-3">
                    <div class="flex flex-col">
                      <span class="font-semibold text-white text-sm leading-tight">{{newsItem.title}}</span>
                      <span class="text-gray-400 text-xs">{{newsItem.date}}</span>
                    </div>
                  </div>
                </li>
              }
            </ul>
          </section>
        </aside>
      </div>
      
      <section class="w-full max-w-6xl mx-auto mt-24 mb-12">
        <h2 class="text-3xl md:text-5xl font-extrabold text-center text-white mb-12">News</h2>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (newsItem of newsItems; track newsItem.id) {
            <div class="bg-[#23262F] rounded-lg p-6 border border-gray-700 hover:border-gray-600 transition-all duration-200 hover:transform hover:-translate-y-1 hover:shadow-lg">
              <div class="bg-yellow-400 text-black px-3 py-1 rounded-full text-xs font-semibold text-center uppercase inline-block mb-4">
                {{newsItem.category}}
              </div>
              <h3 class="text-lg font-semibold text-white mb-3 line-clamp-2 leading-tight">
                {{newsItem.title}}
              </h3>
              <p class="text-gray-400 text-sm mb-4 line-clamp-3 leading-relaxed">
                {{newsItem.description}}
              </p>
              <div class="text-gray-500 text-xs font-medium">
                {{newsItem.date}}
              </div>
            </div>
          }
        </div>
      </section>
      
      <section class="w-full max-w-4xl mx-auto mt-24 mb-12">
        <h2 class="text-3xl md:text-5xl font-extrabold text-center text-gray-100 mb-12">Frequently Asked Questions</h2>
        <ul class="flex flex-col gap-6">
          @for (faq of faqs; track faq.id) {
            <li class="bg-transparent rounded-lg px-2 md:px-6 py-4">
              <div class="flex items-center justify-between w-full">
                <div class="flex items-center gap-4 cursor-pointer flex-1" (click)="toggleFaq(faq.id)">
                  <span class="w-8 h-8 flex items-center justify-center rounded bg-[#23262F] text-gray-200 font-bold">{{faq.id}}</span>
                  <span class="text-lg md:text-xl text-white font-medium">{{faq.question}}</span>
                </div>
                <button type="button" class="w-8 h-8 flex items-center justify-center rounded focus:outline-none focus:ring-2 focus:ring-yellow-400 ml-4 flex-shrink-0" (click)="toggleFaq(faq.id)" [attr.aria-expanded]="openedFaq() === faq.id" [attr.aria-controls]="'faq-answer-' + faq.id" aria-label="Expand answer">
                  <span class="text-2xl text-gray-200 font-bold">{{openedFaq() === faq.id ? '−' : '+'}}</span>
                </button>
              </div>
              @if (openedFaq() === faq.id) {
                <div [attr.id]="'faq-answer-' + faq.id" class="overflow-hidden transition-all duration-300 ease-in-out mt-3" style="max-height: 500px;">
                  <p class="text-gray-400 text-base">{{faq.answer}}</p>
                </div>
              }
            </li>
          }
        </ul>
      </section>
      
      <section class="w-full flex flex-col items-center justify-center py-16 bg-[#23262F]">
        <h2 class="text-3xl md:text-5xl font-extrabold text-center text-gray-100 mb-8">Start earning today</h2>
        <button (click)="signUp()" class="px-10 py-4 rounded bg-yellow-400 text-black font-semibold text-lg shadow hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-400" role="button" aria-label="Sign Up Now">Sign Up Now</button>
      </section>
    </main>
  `,
  styles: [`
    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    
    .line-clamp-3 {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `]
})
export class LandingPageComponent implements OnInit {
signUp() {
    this.router.navigate(['/signup']);
}
  stocks: Stock[] = [];
  loadingStocks = signal(false);
  
  newsItems: NewsItem[] = [
    {
      id: 1,
      title: "Federal Reserve Announces New Interest Rate Decision",
      description: "The Federal Reserve has decided to maintain current interest rates at 5.25-5.50%, citing ongoing inflation concerns and economic stability measures.",
      date: "March 15, 2025",
      category: "Economy"
    },
    {
      id: 2,
      title: "Tech Giants Report Strong Q4 Earnings",
      description: "Major technology companies including Apple, Microsoft, and Google have reported better-than-expected earnings for the fourth quarter, driving market optimism.",
      date: "March 14, 2025",
      category: "Technology"
    },
    {
      id: 3,
      title: "Cryptocurrency Market Sees Major Rally",
      description: "Bitcoin and other major cryptocurrencies have surged over 15% this week following institutional adoption announcements and regulatory clarity.",
      date: "March 13, 2025",
      category: "Crypto"
    },
    {
      id: 4,
      title: "Oil Prices Stabilize Amid Global Supply Concerns",
      description: "Crude oil prices have stabilized around $75 per barrel after weeks of volatility, with OPEC+ maintaining production cuts through 2025.",
      date: "March 12, 2025",
      category: "Energy"
    },
    {
      id: 5,
      title: "Housing Market Shows Signs of Recovery",
      description: "Home sales increased by 8% month-over-month, signaling potential recovery in the housing market as mortgage rates begin to decline.",
      date: "March 11, 2025",
      category: "Real Estate"
    },
    {
      id: 6,
      title: "Electric Vehicle Sales Hit Record High",
      description: "EV sales have reached an all-time high this quarter, with Tesla, Ford, and other manufacturers reporting strong delivery numbers.",
      date: "March 10, 2025",
      category: "Automotive"
    }
  ];

  faqs = [
    {
      id: 1,
      question: "What is a stock market?",
      answer: "A stock market is a marketplace where shares of publicly held companies are issued, bought, and sold. It provides companies with access to capital and investors with ownership in companies and the potential for gains based on their performance."
    },
    {
      id: 2,
      question: "How do I buy stocks?",
      answer: "To buy stocks, you need to open an account with a brokerage platform, deposit funds, and place a buy order for the stock you want. The order is executed on the stock exchange, and the shares are credited to your account."
    },
    {
      id: 3,
      question: "What is a stock ticker symbol?",
      answer: "A stock ticker symbol is a unique series of letters representing a particular publicly traded company on a stock exchange. For example, AAPL for Apple Inc. and TSLA for Tesla, Inc."
    },
    {
      id: 4,
      question: "What does market capitalization mean?",
      answer: "Market capitalization (market cap) is the total value of a company's outstanding shares of stock. It is calculated by multiplying the current share price by the total number of outstanding shares."
    },
    {
      id: 5,
      question: "What is the difference between stocks and ETFs?",
      answer: "Stocks represent ownership in a single company, while ETFs (Exchange-Traded Funds) are investment funds that hold a basket of stocks or other assets and trade on exchanges like stocks."
    },
    {
      id: 6,
      question: "How can I track stock prices in real time?",
      answer: "You can track real-time stock prices using financial news websites, brokerage platforms, or dedicated stock market apps that provide live data, charts, and alerts."
    },
  ];
  openedFaq = signal<number | null>(null);
  toggleFaq(id: number) {
    this.openedFaq.set(this.openedFaq() === id ? null : id);
  }
  public googleIcon: SafeHtml;

  constructor(private sanitizer: DomSanitizer, private router: Router, private finnhub: FinnhubService, private http: HttpClient) {
    this.googleIcon = this.sanitizer.bypassSecurityTrustHtml(siGoogle.svg);
  }

  ngOnInit() {
    const user = localStorage.getItem('user');
    if (user) {
      this.router.navigate(['/overview']);
      return;
    }
    
    this.fetchTopStocks();
  }

  fetchTopStocks() {
    this.loadingStocks.set(true);
    
    const topSymbols = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA'];
    const symbolToName: Record<string, string> = {
      'AAPL': 'Apple',
      'MSFT': 'Microsoft',
      'GOOGL': 'Alphabet',
      'AMZN': 'Amazon',
      'TSLA': 'Tesla',
    };
    const symbolToColor: Record<string, string> = {
      'AAPL': '#A2AAAD',
      'MSFT': '#737373',
      'GOOGL': '#4285F4',
      'AMZN': '#FF9900',
      'TSLA': '#CC0000',
    };
    forkJoin(topSymbols.map(symbol => this.finnhub.getQuote(symbol))).subscribe({
      next: (quotes) => {
        this.stocks = topSymbols.map((symbol, i) => {
          const quote = quotes[i];
          const price = quote.c;
          const change = quote.dp; 
          const rawChange = quote.d; 
          let color = '#888888';
          if (change > 0) color = '#22c55e'; 
          else if (change < 0) color = '#ef4444'; 
          
          let changeUp: boolean | undefined = undefined;
          if (rawChange > 0) changeUp = true;
          else if (rawChange < 0) changeUp = false;
          return {
            symbol,
            name: symbolToName[symbol] || symbol,
            price: price ? `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-',
            change: (change > 0 ? '+' : '') + (change ? change.toFixed(2) : '0.00') + '%',
            color: color,
            changeUp: changeUp,
          };
        });
        this.loadingStocks.set(false);
      },
      error: (err) => {
        this.stocks = [];
        this.loadingStocks.set(false);
      }
    });
  }

  handleViewAllStocks() {
    // Scroll to the news section on the same page
    const user = localStorage.getItem('user');
    if (user) {
      this.router.navigate(['/overview']);
    } else {
      this.router.navigate(['/login']);
    }
  }

  handleViewAllNews() {
    // Scroll to the news section on the same page
    const newsSection = document.querySelector('section.w-full.max-w-6xl') || 
                       document.querySelector('h2:contains("News")') ||
                       document.querySelector('.news-section');
    if (newsSection) {
      newsSection.scrollIntoView({ behavior: 'smooth' });
    }
  }

  loginWithGoogle() {
    // Google OAuth login functionality
    console.log('Google login clicked');
    // You can implement Google OAuth here
    // For now, redirect to login page
    this.router.navigate(['/login'], { queryParams: { provider: 'google' } });
  }

  loginWithApple() {
    // Apple OAuth login functionality
    console.log('Apple login clicked');
    // You can implement Apple OAuth here
    // For now, redirect to login page
    this.router.navigate(['/login'], { queryParams: { provider: 'apple' } });
  }
} 