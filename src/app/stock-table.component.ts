import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { NgClass, NgFor, NgIf } from '@angular/common';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-stock-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, NgFor, NgIf, TableModule, FormsModule],
  template: `
    <!-- Category Tabs -->
    <div class="flex gap-6 text-lg font-medium mb-4">
      <button *ngFor="let cat of markets" (click)="onMarketChange(cat)" [ngClass]="currentMarket === cat ? 'text-yellow-400 border-b-2 border-yellow-400' : 'text-gray-400'" class="pb-2 focus:outline-none">{{cat}}</button>
    </div>
    <!-- Search Input -->
    <div class="flex items-center mb-6" style="width:235px;">
      <input
        type="text"
        [ngModel]="searchTerm"
        (ngModelChange)="onSearch($event)"
        placeholder="Search Stock Name"
        style="padding: 0px; padding-left: 10px;"
        class="pl-10 pr-4 h-10 w-[235px] rounded-lg bg-[#23262F] text-gray-300 border border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 placeholder-gray-400 text-base"
      />
    </div>
    <!-- Loading Spinner -->
    <div *ngIf="loading" class="flex justify-center items-center py-12">
      <div class="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
    </div>
    <p-table
      [value]="pagedStocks"
      [paginator]="true"
      [rows]="10"
      [totalRecords]="totalRecords"
      [rowsPerPageOptions]="[10]"
      [lazy]="true"
      (onLazyLoad)="onLazyLoad($event)"
      class="p-datatable-sm bg-[#181A20] rounded-xl"
      styleClass="w-full border-separate border-spacing-0"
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
            <button class="flex items-center gap-1 text-yellow-400 hover:text-yellow-300 focus:outline-none" (click)="action.emit(stock)">
              <i class="pi pi-star text-lg"></i>
              <span class="text-xs">{{actionLabel}}</span>
            </button>
          </td>
        </tr>
      </ng-template>
    </p-table>
    <div *ngIf="!loading && pagedStocks.length === 0 && hasLoadedOnce" class="text-center text-gray-400 py-12">
      No stocks found.
    </div>
  `,
  styles: [``]
})
export class StockTableComponent {
  @Input() pagedStocks: any[] = [];
  @Input() totalRecords = 0;
  @Input() loading = false;
  @Input() hasLoadedOnce = false;
  @Input() markets: string[] = [];
  @Input() currentMarket = '';
  @Input() searchTerm = '';
  @Input() actionLabel = 'Add to Favorites';
  @Output() action = new EventEmitter<any>();
  @Output() marketChange = new EventEmitter<string>();
  @Output() search = new EventEmitter<string>();
  @Output() lazyLoad = new EventEmitter<any>();

  onMarketChange(cat: string) {
    this.marketChange.emit(cat);
  }
  onSearch(term: string) {
    this.search.emit(term);
  }
  onLazyLoad(event: any) {
    this.lazyLoad.emit(event);
  }
} 