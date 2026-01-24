const FINNHUB_API_KEY = 'd3kehs1r01qh1e0v7btgd3kehs1r01qh1e0v7bu0'; // MAKE SURE YOUR KEY IS HERE
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

const TOP_STOCKS_SYMBOLS = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'NVDA', 'META'];

// THIS FUNCTION IS NOW CORRECTLY EXPORTED
export const fetchStockQuote = async (symbol: string) => {
  const response = await fetch(`${FINNHUB_BASE_URL}/quote?symbol=${symbol}&token=${FINNHUB_API_KEY}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch quote for ${symbol}`);
  }
  const data = await response.json();
  // We add the symbol and format the data for the AddAssetScreen
  return {
    symbol: symbol,
    price: data.c,
    changePercent: data.dp ?? 0,
    previousClose: data.pc ?? null,
  };
};

// This function uses Promise.all to fetch all top stocks in parallel.
export const getTopStocks = async () => {
  try {
    // We map over the symbols and call the exported fetchStockQuote function
    const promises = TOP_STOCKS_SYMBOLS.map(symbol => fetchStockQuote(symbol));
    const results = await Promise.all(promises);
    return results;
  } catch (error) {
    console.error('Finnhub API Error in getTopStocks:', error);
    return [];
  }
};

// Search function.
export const searchStocks = async (query: string) => {
  if (!query) return [];
  try {
    const response = await fetch(`${FINNHUB_BASE_URL}/search?q=${query}&token=${FINNHUB_API_KEY}`);
    if (!response.ok) {
      throw new Error('Failed to search stocks');
    }
    const data = await response.json();
    return data.result.filter((item: any) => item.type === 'Common Stock' && !item.symbol.includes('.'));
  } catch (error) {
    console.error('Finnhub API Error in searchStocks:', error);
    return [];
  }
};

export const fetchMultipleStockQuotes = async (symbols: string[]) => {
  if (!symbols.length) {
    return {};
  }

  const uniqueSymbols = Array.from(new Set(symbols.filter(Boolean)));
  const entries = await Promise.all(
    uniqueSymbols.map(async (ticker) => {
      try {
        const quote = await fetchStockQuote(ticker);
        return [ticker, quote] as const;
      } catch (error) {
        console.warn(`Failed to fetch quote for ${ticker}:`, error);
        return [ticker, null] as const;
      }
    })
  );

  return Object.fromEntries(entries.filter(([, quote]) => quote)) as Record<string, Awaited<ReturnType<typeof fetchStockQuote>>>;
};