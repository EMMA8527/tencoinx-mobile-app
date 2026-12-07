export interface WhiteBitAsset {
  symbol: string;
  name: string;
  canWithdraw: boolean;
  canDeposit: boolean;
  networks: string[];
}

export interface WhiteBitTicker {
  pair: string;
  lastPrice: string;
  quoteVolume: string;
  baseVolume: string;
  change: string;
}

export interface WhiteBitCoin {
  symbol: string;
  name: string;
  price: number;
  volume24h: number;
  change24h: number;
  canWithdraw: boolean;
  canDeposit: boolean;
  networks: string[];
  logo: string;
  rank: number;
}

const LOGO_URL = (s: string) => `https://assets.coincap.io/assets/icons/${s.toLowerCase()}@2x.png`;

export async function fetchWhiteBitTop300(): Promise<WhiteBitCoin[]> {
  console.log('[WhiteBIT] Fetching assets and ticker data...');

  const [assetsRes, tickerRes] = await Promise.all([
    fetch('https://whitebit.com/api/v4/public/assets'),
    fetch('https://whitebit.com/api/v4/public/ticker'),
  ]);

  if (!assetsRes.ok || !tickerRes.ok) {
    throw new Error('Failed to fetch WhiteBIT data');
  }

  const assetsData: Record<string, {
    name: string;
    can_withdraw: boolean;
    can_deposit: boolean;
    networks?: {
      deposits?: string[];
      withdraws?: string[];
    };
  }> = await assetsRes.json();

  const tickerData: Record<string, {
    last_price: string;
    quote_volume: string;
    base_volume: string;
    change: string;
  }> = await tickerRes.json();

  const usdtPairs: Record<string, { price: number; volume: number; change: number }> = {};

  for (const [pair, data] of Object.entries(tickerData)) {
    if (pair.endsWith('_USDT') && !pair.includes('PERP')) {
      const symbol = pair.replace('_USDT', '');
      const price = parseFloat(data.last_price) || 0;
      const volume = parseFloat(data.quote_volume) || 0;
      const change = parseFloat(data.change) || 0;

      if (price > 0) {
        usdtPairs[symbol] = { price, volume, change };
      }
    }
  }

  const coins: WhiteBitCoin[] = [];

  for (const [symbol, asset] of Object.entries(assetsData)) {
    const ticker = usdtPairs[symbol];
    if (!ticker) continue;

    const networks: string[] = [
      ...(asset.networks?.deposits ?? []),
      ...(asset.networks?.withdraws ?? []),
    ].filter((v, i, a) => a.indexOf(v) === i);

    coins.push({
      symbol: symbol.toUpperCase(),
      name: asset.name || symbol,
      price: ticker.price,
      volume24h: ticker.volume,
      change24h: ticker.change,
      canWithdraw: asset.can_withdraw,
      canDeposit: asset.can_deposit,
      networks,
      logo: LOGO_URL(symbol),
      rank: 0,
    });
  }

  coins.sort((a, b) => b.volume24h - a.volume24h);

  const top300 = coins.slice(0, 300);
  top300.forEach((coin, idx) => {
    coin.rank = idx + 1;
  });

  console.log('[WhiteBIT] Fetched', top300.length, 'coins sorted by volume');
  return top300;
}
