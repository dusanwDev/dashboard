import { Component, ChangeDetectionStrategy, signal, inject, OnInit } from '@angular/core';
import { NgClass, NgStyle } from '@angular/common';
import { siGoogle } from 'simple-icons/icons';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';

interface Stock {
  symbol: string;
  name: string;
  price: string;
  change: string;
  color: string;
}


@Component({
  selector: 'app-landing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, NgStyle],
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
            <ul class="divide-y divide-gray-700">
              @for (stock of stocks; track stock.symbol) {
                <li class="flex items-center justify-between py-2">
                  <div class="flex items-center gap-2">
                    <span class="pi pi-circle-on text-xl" [ngStyle]="{ color: stock.color }" aria-hidden="true"></span>
                    <span class="font-bold text-white">{{stock.symbol}}</span>
                    <span class="text-gray-400">{{stock.name}}</span>
                  </div>
                  <div class="flex items-center gap-4">
                    <span class="text-white">{{stock.price}}</span>
                    <span class="font-semibold" [ngClass]="stock.change.startsWith('-') ? 'text-red-400' : 'text-green-400'">{{stock.change}}</span>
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
  stocks: Stock[] = [
    { symbol: 'BTC', name: 'Bitcoin', price: '$106,994.43', change: '-0.21%', color: '#F7931A' },
    { symbol: 'ETH', name: 'Ethereum', price: '$2,444.04', change: '-0.08%', color: '#627EEA' },
    { symbol: 'BNB', name: 'BNB', price: '$644.79', change: '-0.14%', color: '#F3BA2F' },
    { symbol: 'XRP', name: 'XRP', price: '$2.09', change: '-3.89%', color: '#23292F' },
    { symbol: 'SOL', name: 'Solana', price: '$141.98', change: '-1.11%', color: '#00FFA3' },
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

  constructor(private sanitizer: DomSanitizer, private router: Router) {
    this.googleIcon = this.sanitizer.bypassSecurityTrustHtml(siGoogle.svg);
  }

  ngOnInit() {
    const user = localStorage.getItem('user');
    if (user) {
      this.router.navigate(['/overview']);
    }
    // If not logged in, stay on landing page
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