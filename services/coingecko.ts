const BASE_URL = 'https://api.coingecko.com/api/v3';

// Fetches a list of top cryptocurrencies by market cap
export const getTopCryptos = async () => {
  try {
    const response = await fetch(
      `${BASE_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&sparkline=false`
    );
    if (!response.ok) {
      throw new Error('Failed to fetch crypto data');
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('CoinGecko API Error:', error);
    return []; // Return an empty array on error
  }
};

export const searchCryptos = async (query: string) => {
  if (!query) return [];
  try {
    const response = await fetch(`${BASE_URL}/search?query=${query}`);
    if (!response.ok) {
      throw new Error('Failed to search crypto data');
    }
    const data = await response.json();
    return data.coins; // The search results are in the 'coins' property
  } catch (error) {
    console.error('CoinGecko Search Error:', error);
    return [];
  }
};

// services/coingecko.ts

export interface CryptoQuote {
  price: number;
  changePercent24h: number;
}

const mapIds = (ids: string[]) =>
  Array.from(new Set(ids.filter(Boolean))).map((value) => value.trim().toLowerCase()).filter(Boolean);

export const getCryptoQuotes = async (ids: string[]): Promise<Record<string, CryptoQuote>> => {
  const uniqueIds = mapIds(ids);
  if (!uniqueIds.length) {
    return {};
  }

  try {
    const params = new URLSearchParams({
      vs_currency: 'usd',
      ids: uniqueIds.join(','),
      order: 'market_cap_desc',
      per_page: uniqueIds.length.toString(),
      page: '1',
      sparkline: 'false',
      price_change_percentage: '24h',
    });

    const response = await fetch(`${BASE_URL}/coins/markets?${params.toString()}`);
    if (!response.ok) {
      throw new Error('Failed to fetch crypto quotes');
    }

    const data = await response.json();
    const result: Record<string, CryptoQuote> = {};

    (data as any[]).forEach((coin) => {
      const coinId = (coin.id || '').toLowerCase();
      if (coinId) {
        result[coinId] = {
          price: coin.current_price ?? 0,
          changePercent24h: coin.price_change_percentage_24h ?? 0,
        };
      }
    });

    return result;
  } catch (error) {
    console.error('CoinGecko Quotes Error:', error);
    return {};
  }
};

export const getCryptoQuote = async (id?: string | null): Promise<CryptoQuote | null> => {
  const trimmedId = (id ?? '').trim().toLowerCase();
  if (!trimmedId) {
    console.warn('CoinGecko Quote Warning: missing crypto id');
    return null;
  }

  const quotes = await getCryptoQuotes([trimmedId]);
  return quotes[trimmedId] ?? null;
};