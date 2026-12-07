export interface MarketTicker {
  id?: number | string;
  cmcId?: number | string;
  rank?: number;
  cmc_rank?: number;
  symbol?: string;
  baseCoin?: string;
  quoteCoin?: string;
  name?: string;
  logo?: string;
  price?: number;
  change24h?: number;
  percent_change_24h?: number;
  volume24h?: number;
  marketCap?: number;
  status?: string;
}

export interface MarketTickerDetailsResponse {
  success?: boolean;
  data?: MarketTicker;
}
