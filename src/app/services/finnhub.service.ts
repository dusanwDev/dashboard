import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class FinnhubService {
  private apiKey = 'd1ej2vhr01qjssrkf1b0d1ej2vhr01qjssrkf1bg';
  private baseUrl = 'https://finnhub.io/api/v1';

  constructor(private http: HttpClient) {}

  getQuote(symbol: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/quote?symbol=${symbol}&token=${this.apiKey}`);
  }

  // Get all S&P 500 stocks (constituents)
  getSP500Constituents(): Observable<{symbol: string}[]> {
    return this.http.get<{constituents: string[]}>(`${this.baseUrl}/index/constituents?symbol=%5EGSPC&token=${this.apiKey}`)
      .pipe(
        map(res => res.constituents.map(symbol => ({ symbol })))
      );
  }

  getUSStockSymbols(): Observable<{symbol: string, description: string}[]> {
    return this.http.get<any[]>(`${this.baseUrl}/stock/symbol?exchange=US&token=${this.apiKey}`)
      .pipe(
        map(res => res.map(stock => ({ symbol: stock.symbol, description: stock.description })))
      );
  }

}
