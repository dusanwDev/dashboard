import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="w-full border-t border-gray-700 bg-[#181A20] py-4 text-gray-300 text-sm" role="contentinfo">
      <div class="w-full max-w-7xl px-5">
        <div class="text-left">
          StockMarket 2025
        </div>
      </div>
    </footer>
  `,
  styles: [``]
})
export class FooterComponent {} 