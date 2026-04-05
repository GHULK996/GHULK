import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CryptoToken } from '../models/account.model';

export interface CryptoPrice {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
}

/** Cached prices keyed by token symbol (uppercase, e.g. 'BTC') */
export type CryptoPriceMap = Record<string, CryptoPrice>;

@Injectable({ providedIn: 'root' })
export class CryptoService {
  private readonly http = inject(HttpClient);

  private readonly _prices = signal<CryptoPriceMap>({});
  private readonly _loading = signal(true);
  private readonly _error = signal<string | null>(null);

  private intervalId: ReturnType<typeof setInterval> | null = null;
  private refCount = 0;

  readonly prices = this._prices.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  private readonly API_URL = 'http://localhost:3000/api/crypto/prices';

  startPolling(_vsCurrency = 'usd'): void {
    this.refCount++;
    if (this.refCount === 1) {
      this.fetchPrices();
      this.intervalId = setInterval(() => this.fetchPrices(), 120_000);
    }
  }

  stopPolling(): void {
    this.refCount--;
    if (this.refCount <= 0) {
      this.refCount = 0;
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    }
  }

  /** No-op kept for API compatibility */
  setVsCurrency(_currency: string): void {}

  /** Get the fiat value (USD) for a given token amount */
  getFiatValue(token: CryptoToken, amount: number): number | null {
    const priceMap = this._prices();
    const price = priceMap[token];
    if (!price) return null;
    return amount * price.current_price;
  }

  /** Get the current USD price for a given token */
  getTokenPrice(token: CryptoToken): number | null {
    const priceMap = this._prices();
    return priceMap[token]?.current_price ?? null;
  }

  formatPrice(price: number): string {
    if (price >= 1) {
      return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  }

  formatTokenAmount(amount: number, token: CryptoToken): string {
    const decimals = token === 'USDT' ? 2 : 8;
    const fixed = amount.toFixed(decimals);
    return fixed.replace(/\.?0+$/, '') || '0';
  }

  private fetchPrices(): void {
    this.http.get<CryptoPriceMap>(this.API_URL).subscribe({
      next: (data) => {
        this._prices.set(data);
        this._loading.set(false);
        this._error.set(null);
      },
      error: () => {
        this._error.set('Failed to load crypto prices');
        this._loading.set(false);
      },
    });
  }
}
