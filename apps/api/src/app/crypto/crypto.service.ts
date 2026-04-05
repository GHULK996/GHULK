import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import axios from 'axios';
import * as https from 'https';
import * as fs from 'fs';
import * as path from 'path';
import { CRYPTO_TOKENS, CryptoToken } from '../accounts/accounts.constants';

/** CoinGecko id for each supported token */
const TOKEN_COINGECKO_IDS: Record<CryptoToken, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  SOL: 'solana',
  XRP: 'ripple',
  USDT: 'tether',
};

export interface CryptoPrice {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
}

export type CryptoPriceMap = Record<string, CryptoPrice>;

type SimplePriceResponse = Record<string, { usd: number; usd_24h_change?: number }>;

const REVERSE_MAP: Record<string, CryptoToken> = Object.entries(TOKEN_COINGECKO_IDS)
  .reduce((acc, [sym, id]) => ({ ...acc, [id]: sym as CryptoToken }), {} as Record<string, CryptoToken>);

@Injectable()
export class CryptoService implements OnModuleInit {
  private readonly logger = new Logger(CryptoService.name);
  private cache: CryptoPriceMap = {};
  private lastFetchedAt = 0;
  private readonly CACHE_TTL_MS = 60_000; // 1 minute
  private readonly API_URL = 'https://api.coingecko.com/api/v3/simple/price';
  private readonly COIN_IDS = Object.values(TOKEN_COINGECKO_IDS).join(',');
  private readonly httpsAgent = new https.Agent({ rejectUnauthorized: false });
  private readonly CACHE_FILE = path.join(process.cwd(), 'apps/api/.crypto-cache.json');

  onModuleInit(): void {
    // Load persisted cache from disk so prices are available immediately after restart
    try {
      if (fs.existsSync(this.CACHE_FILE)) {
        const raw = fs.readFileSync(this.CACHE_FILE, 'utf-8');
        this.cache = JSON.parse(raw);
        this.logger.log('Loaded persisted crypto price cache from disk');
      }
    } catch {
      // ignore parse errors
    }
    // Eagerly fetch fresh prices in background
    this.getPrices().catch(() => {});
  }

  async getPrices(): Promise<CryptoPriceMap> {
    if (Date.now() - this.lastFetchedAt < this.CACHE_TTL_MS && Object.keys(this.cache).length > 0) {
      return this.cache;
    }
    try {
      const { data } = await axios.get<SimplePriceResponse>(this.API_URL, {
        params: { ids: this.COIN_IDS, vs_currencies: 'usd', include_24hr_change: 'true' },
        timeout: 10_000,
        httpsAgent: this.httpsAgent,
      });
      const map: CryptoPriceMap = {};
      for (const [coinId, info] of Object.entries(data)) {
        const tokenKey = REVERSE_MAP[coinId];
        if (!tokenKey) continue;
        map[tokenKey] = {
          id: coinId,
          symbol: tokenKey.toLowerCase(),
          name: CRYPTO_TOKENS[tokenKey],
          current_price: info.usd,
          price_change_percentage_24h: info.usd_24h_change ?? 0,
        };
      }
      this.cache = map;
      this.lastFetchedAt = Date.now();
      // Persist to disk for restart resilience
      try { fs.writeFileSync(this.CACHE_FILE, JSON.stringify(map)); } catch { /* non-critical */ }
      return map;
    } catch (err: any) {
      this.logger.warn(
        `Failed to fetch crypto prices from CoinGecko: ${err?.response?.status ?? ''} ${err?.message ?? err}`,
      );
      // Return stale cache if available
      return this.cache;
    }
  }

  /** Get the USD price for a single token (from cache) */
  getTokenPrice(token: CryptoToken): number | null {
    return this.cache[token]?.current_price ?? null;
  }

  /** Convert a crypto amount to its USD fiat equivalent */
  getFiatValue(token: CryptoToken, amount: number): number | null {
    const price = this.cache[token]?.current_price;
    if (price == null) return null;
    return amount * price;
  }
}
