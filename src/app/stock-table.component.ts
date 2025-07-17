import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { NgClass, NgFor, NgIf, CommonModule } from '@angular/common';

@Component({
  selector: 'app-stock-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, NgClass, NgFor, NgIf],
  template: `
    <div *ngIf="loading" class="flex justify-center items-center py-12">
      <div class="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
    </div>
    <ng-container *ngIf="!loading && (pagedStocks.length > 0 || hasLoadedOnce)">
      <table class="min-w-full divide-y divide-gray-700">
        <thead>
          <tr>
            <th class="text-left" style="color: #848E9C;">Symbol</th>
            <th class="text-left" style="color: #848E9C;">Description</th>
            <th *ngIf="market === 'S&P 500'" class="text-left" style="color: #848E9C;">Sector</th>
            <th *ngIf="market === 'S&P 500'" class="text-left" style="color: #848E9C;">Sub-Industry</th>
            <th class="text-left" style="color: #848E9C;">Price</th>
            <th class="text-left" style="color: #848E9C;">Change</th>
            <th class="text-left" style="color: #848E9C;"></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let stock of pagedStocks">
            <td class="text-white border-none">{{stock.symbol}}</td>
            <td class="text-white border-none">{{stock.description}}</td>
            <td *ngIf="market === 'S&P 500'" class="text-white border-none">{{stock.sector}}</td>
            <td *ngIf="market === 'S&P 500'" class="text-white border-none">{{stock.subIndustry}}</td>
            <td class="text-white border-none">{{ "$" + (stock.price | number:'1.2-2') }}</td>
            <td class="text-white border-none">
              <span class="font-semibold" [ngClass]="stock.changeUp === true ? 'text-green-400' : stock.changeUp === false ? 'text-red-400' : 'text-gray-400'">{{stock.change}}</span>
            </td>
            <td class="text-white border-none">
              <button class="flex items-center gap-1 text-yellow-400 hover:text-yellow-300 focus:outline-none" (click)="action.emit(stock)">
                <i [class]="actionLabel" style="color: #FFD700;font-size: 1rem" ></i>
                
              </button>
            </td>
          </tr>
          <tr *ngIf="pagedStocks.length === 0"><td colspan="7" class="text-center text-gray-400 py-4">No stocks found.</td></tr>
        </tbody>
      </table>
      <div class="flex justify-end mt-8 gap-0.5" style="font-size: 14px;">
        <button (click)="goToPage(0)" [disabled]="currentPage === 0" class="px-1.5 py-1 rounded text-white" aria-label="First page">&lt;&lt;</button>
        <button (click)="goToPage(currentPage - 1)" [disabled]="currentPage === 0" class="px-1.5 py-1 rounded text-white" aria-label="Previous page">&lt;</button>
        <ng-container *ngFor="let page of paginationRange">
          <button
            *ngIf="isNumber(page); else ellipsis"
            (click)="goToPage(+page - 1)"
            [ngClass]="{
              'bg-gray-700 text-yellow-400': currentPage === (+page - 1),
              'bg-transparent text-white hover:bg-gray-800': currentPage !== (+page - 1)
            }"
            class="px-2 py-1 rounded transition mx-0.5"
          >
            {{ page }}
          </button>
          <ng-template #ellipsis>
            <span class="px-2 py-1 text-gray-400 select-none">...</span>
          </ng-template>
        </ng-container>
        <button (click)="goToPage(currentPage + 1)" [disabled]="currentPage + 1 >= totalPages" class="px-1.5 py-1 rounded text-white" aria-label="Next page">&gt;</button>
        <button (click)="goToPage(totalPages - 1)" [disabled]="currentPage + 1 >= totalPages" class="px-1.5 py-1 rounded text-white" aria-label="Last page">&gt;&gt;</button>
      </div>
    </ng-container>
  `,
  styles: [``]
})
export class StockTableComponent {
  @Input() pagedStocks: any[] = [];
  @Input() loading = false;
  @Input() hasLoadedOnce = false;
  @Input() actionLabel = '';
  @Input() currentPage = 0;
  @Input() totalPages = 1;
  @Input() paginationRange: (number | string)[] = [];
  @Input() market: string = '';
  @Output() action = new EventEmitter<any>();
  @Output() pageChange = new EventEmitter<number>();

  goToPage(page: number) {
    this.pageChange.emit(page);
  }
  isNumber(x: any): x is number {
    return typeof x === 'number';
  }
} 