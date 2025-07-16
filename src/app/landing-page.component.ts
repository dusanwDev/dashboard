import { Component, ChangeDetectionStrategy, signal, inject, OnInit } from '@angular/core';
import { NgClass, NgStyle } from '@angular/common';
import { CommonModule } from '@angular/common';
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
  changeUp?: boolean; // true if price went up, false if down, undefined if unchanged
}


@Component({
  selector: 'app-landing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, NgClass, NgStyle],
  template: `
    <main class="flex flex-col min-h-screen items-center justify-center px-4 py-8 bg-[#181A20]" tabindex="-1" aria-label="Landing page main content">
      <div class="w-full max-w-7xl flex-1 flex flex-col lg:flex-row gap-12 items-center justify-between">
        <!-- Left: Hero & Signup -->
        <section class="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left">
          <h2 class="text-5xl md:text-7xl font-extrabold mb-2 text-yellow-400">278,645,494</h2>
          <h3 class="text-5xl md:text-7xl font-extrabold mb-8 text-white leading-tight">USERS<br />TRUST US</h3>


        </section>
        <!-- Right: Stocks & News -->
        <aside class="flex flex-col gap-6 w-full max-w-md" aria-label="Market and news">
          <!-- Stocks Card -->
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
          <!-- News Card -->
        </aside>
      </div>
      <section class="w-full max-w-4xl mx-auto mt-24 mb-12">
        <h2 class="text-3xl md:text-5xl font-extrabold text-center text-gray-100 mb-12">Frequently Asked Questions</h2>
        <ul class="flex flex-col gap-6">
          @for (faq of faqs; track faq.id) {
            <li class="bg-transparent rounded-lg px-2 md:px-6 py-4">
              <div class="flex items-center justify-between w-full">
                <div class="flex items-center gap-4">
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
      <!-- Call to Action Section -->
      <section class="w-full flex flex-col items-center justify-center py-16 bg-[#23262F]">
        <h2 class="text-3xl md:text-5xl font-extrabold text-center text-gray-100 mb-8">Start earning today</h2>
        <button (click)="signUp()" class="px-10 py-4 rounded bg-yellow-400 text-black font-semibold text-lg shadow hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-400" role="button" aria-label="Sign Up Now">Sign Up Now</button>
      </section>
    </main>
  `,
  styles: [``]
})
export class LandingPageComponent implements OnInit {
signUp() {
    this.router.navigate(['/signup']);
}
  stocks: Stock[] = [];
  loadingStocks = signal(false);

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
    // If not logged in, stay on landing page
    this.fetchTopStocks();
  }

  fetchTopStocks() {
    this.loadingStocks.set(true);
    // Top 5 US stocks by market cap (can be changed as needed)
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
          const change = quote.dp; // percent change
          const rawChange = quote.d; // absolute change
          let color = '#888888';
          if (change > 0) color = '#22c55e'; // green
          else if (change < 0) color = '#ef4444'; // red
          // else keep gray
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
    const user = localStorage.getItem('user');
    if (user) {
      this.router.navigate(['/overview']);
    } else {
      this.router.navigate(['/login']);
    }
  }
} 