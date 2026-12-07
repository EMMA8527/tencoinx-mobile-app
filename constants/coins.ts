export interface Coin {
  id: string;
  symbol: string;
  name: string;
  logo: string;
  price: number;
  change24h: number;
  marketCap: number;
  rank: number;
  volume24h: number;
}

export interface CoinNetwork {
  id: string;
  name: string;
  fee: string;
}

const logo = (s: string) => `https://assets.coincap.io/assets/icons/${s.toLowerCase()}@2x.png`;

const c = (rank: number, sym: string, name: string, price: number, ch: number, mcap: number, vol: number): Coin => ({
  id: sym.toLowerCase(),
  symbol: sym,
  name,
  logo: logo(sym),
  price,
  change24h: ch,
  marketCap: mcap,
  rank,
  volume24h: vol,
});

export const topCoins: Coin[] = [
  c(1, 'BTC', 'Bitcoin', 67234, 1.41, 1320000000000, 28500000000),
  c(2, 'ETH', 'Ethereum', 3456, 2.34, 415000000000, 15200000000),
  c(3, 'USDT', 'Tether', 1.00, -0.02, 112000000000, 52000000000),
  c(4, 'BNB', 'BNB', 587.74, 0.82, 90500000000, 1800000000),
  c(5, 'SOL', 'Solana', 145.30, 5.67, 64000000000, 3200000000),
  c(6, 'XRP', 'XRP', 0.52, -1.23, 28500000000, 1200000000),
  c(7, 'USDC', 'USD Coin', 1.00, 0.01, 33200000000, 7800000000),
  c(8, 'ADA', 'Cardano', 0.45, 1.56, 15800000000, 520000000),
  c(9, 'DOGE', 'Dogecoin', 0.125, 3.21, 17800000000, 980000000),
  c(10, 'TRX', 'TRON', 0.118, 0.45, 10200000000, 380000000),
  c(11, 'AVAX', 'Avalanche', 35.80, -2.15, 13500000000, 620000000),
  c(12, 'LINK', 'Chainlink', 14.25, 4.32, 8300000000, 450000000),
  c(13, 'DOT', 'Polkadot', 6.85, -0.78, 8900000000, 280000000),
  c(14, 'MATIC', 'Polygon', 0.72, 1.92, 6700000000, 350000000),
  c(15, 'TON', 'Toncoin', 5.62, 2.87, 19500000000, 180000000),
  c(16, 'SHIB', 'Shiba Inu', 0.0000225, 6.54, 13200000000, 780000000),
  c(17, 'DAI', 'Dai', 1.00, 0.01, 5300000000, 320000000),
  c(18, 'LTC', 'Litecoin', 72.50, -0.45, 5400000000, 420000000),
  c(19, 'BCH', 'Bitcoin Cash', 245, 1.78, 4800000000, 280000000),
  c(20, 'UNI', 'Uniswap', 7.85, 3.45, 4700000000, 180000000),
  c(21, 'ATOM', 'Cosmos', 8.92, -1.34, 3500000000, 195000000),
  c(22, 'XLM', 'Stellar', 0.112, 0.89, 3200000000, 120000000),
  c(23, 'ETC', 'Ethereum Classic', 26.40, 1.12, 3800000000, 250000000),
  c(24, 'XMR', 'Monero', 165, -0.56, 3000000000, 95000000),
  c(25, 'NEAR', 'NEAR Protocol', 5.15, 7.23, 5200000000, 320000000),
  c(26, 'FIL', 'Filecoin', 5.80, -2.45, 2800000000, 180000000),
  c(27, 'APT', 'Aptos', 8.45, 3.67, 3600000000, 210000000),
  c(28, 'ALGO', 'Algorand', 0.178, -0.92, 1400000000, 65000000),
  c(29, 'ARB', 'Arbitrum', 1.05, 2.34, 2800000000, 350000000),
  c(30, 'OP', 'Optimism', 2.15, 4.56, 2500000000, 280000000),
  c(31, 'VET', 'VeChain', 0.032, 1.23, 2300000000, 85000000),
  c(32, 'ICP', 'Internet Computer', 12.50, -3.21, 5700000000, 120000000),
  c(33, 'HBAR', 'Hedera', 0.078, 2.45, 2700000000, 95000000),
  c(34, 'FTM', 'Fantom', 0.42, 5.12, 1200000000, 180000000),
  c(35, 'GRT', 'The Graph', 0.225, 3.78, 2100000000, 120000000),
  c(36, 'SAND', 'The Sandbox', 0.435, -1.56, 940000000, 75000000),
  c(37, 'MANA', 'Decentraland', 0.385, -0.89, 710000000, 62000000),
  c(38, 'AAVE', 'Aave', 92.50, 2.67, 1350000000, 145000000),
  c(39, 'IMX', 'Immutable', 1.85, 4.23, 2600000000, 95000000),
  c(40, 'AXS', 'Axie Infinity', 7.25, -2.34, 980000000, 55000000),
  c(41, 'THETA', 'Theta Network', 1.15, 1.45, 1150000000, 42000000),
  c(42, 'EGLD', 'MultiversX', 38.50, -0.67, 1050000000, 35000000),
  c(43, 'EOS', 'EOS', 0.78, 0.34, 860000000, 120000000),
  c(44, 'FLOW', 'Flow', 0.72, 2.89, 1080000000, 48000000),
  c(45, 'CHZ', 'Chiliz', 0.082, 5.43, 720000000, 85000000),
  c(46, 'CRV', 'Curve DAO', 0.45, -3.12, 540000000, 95000000),
  c(47, 'LDO', 'Lido DAO', 2.15, 1.78, 1900000000, 65000000),
  c(48, 'MKR', 'Maker', 2850, -0.45, 2570000000, 78000000),
  c(49, 'QNT', 'Quant', 98.50, 0.89, 1190000000, 32000000),
  c(50, 'INJ', 'Injective', 24.80, 6.78, 2350000000, 185000000),
  c(51, 'RUNE', 'THORChain', 5.25, 3.45, 1750000000, 220000000),
  c(52, 'SNX', 'Synthetix', 2.85, -1.67, 920000000, 55000000),
  c(53, 'COMP', 'Compound', 52.30, 0.78, 440000000, 32000000),
  c(54, 'ZEC', 'Zcash', 24.50, -2.34, 380000000, 45000000),
  c(55, 'NEO', 'Neo', 11.80, 1.56, 830000000, 42000000),
  c(56, 'IOTA', 'IOTA', 0.22, 0.45, 670000000, 18000000),
  c(57, 'CAKE', 'PancakeSwap', 2.65, -1.23, 640000000, 85000000),
  c(58, 'KAVA', 'Kava', 0.68, 2.34, 520000000, 15000000),
  c(59, 'XTZ', 'Tezos', 0.92, -0.67, 860000000, 25000000),
  c(60, 'DASH', 'Dash', 28.50, 0.34, 330000000, 42000000),
  c(61, 'ENJ', 'Enjin Coin', 0.32, 4.56, 320000000, 28000000),
  c(62, 'BAT', 'Basic Attention', 0.225, -0.89, 335000000, 22000000),
  c(63, 'ZIL', 'Zilliqa', 0.022, 1.78, 380000000, 18000000),
  c(64, 'WAVES', 'Waves', 1.85, -3.45, 200000000, 25000000),
  c(65, '1INCH', '1inch', 0.38, 2.12, 420000000, 32000000),
  c(66, 'GALA', 'Gala', 0.028, 5.67, 780000000, 120000000),
  c(67, 'CELO', 'Celo', 0.62, -0.45, 320000000, 15000000),
  c(68, 'ANKR', 'Ankr', 0.032, 3.21, 320000000, 22000000),
  c(69, 'RNDR', 'Render', 7.85, 8.45, 3050000000, 280000000),
  c(70, 'SUI', 'Sui', 1.25, 4.56, 1520000000, 320000000),
  c(71, 'SEI', 'Sei', 0.52, 3.78, 1350000000, 185000000),
  c(72, 'PEPE', 'Pepe', 0.0000078, 245.60, 3200000000, 1200000000),
  c(73, 'WLD', 'Worldcoin', 2.45, -5.23, 620000000, 95000000),
  c(74, 'TIA', 'Celestia', 8.50, 6.34, 1850000000, 180000000),
  c(75, 'BLUR', 'Blur', 0.35, -2.78, 420000000, 65000000),
  c(76, 'JUP', 'Jupiter', 0.92, 4.12, 1250000000, 145000000),
  c(77, 'STX', 'Stacks', 2.05, 1.89, 2950000000, 95000000),
  c(78, 'CFX', 'Conflux', 0.185, -1.45, 480000000, 42000000),
  c(79, 'ROSE', 'Oasis Network', 0.098, 0.67, 480000000, 18000000),
  c(80, 'MINA', 'Mina Protocol', 0.72, 2.34, 720000000, 28000000),
  c(81, 'FET', 'Fetch.ai', 2.15, 12.34, 1800000000, 420000000),
  c(82, 'OCEAN', 'Ocean Protocol', 0.85, 5.67, 480000000, 65000000),
  c(83, 'ONDO', 'Ondo Finance', 0.78, 3.45, 1050000000, 85000000),
  c(84, 'PYTH', 'Pyth Network', 0.38, -1.23, 580000000, 42000000),
  c(85, 'JTO', 'Jito', 2.85, 4.56, 580000000, 55000000),
  c(86, 'DYM', 'Dymension', 2.45, -3.67, 420000000, 35000000),
  c(87, 'STRK', 'StarkNet', 1.25, 2.89, 920000000, 78000000),
  c(88, 'WIF', 'dogwifhat', 2.35, 15.67, 2350000000, 580000000),
  c(89, 'BONK', 'Bonk', 0.000022, 8.45, 1450000000, 320000000),
  c(90, 'ENA', 'Ethena', 0.85, 5.23, 1250000000, 185000000),
  c(91, 'FLOKI', 'Floki', 0.000185, 189.40, 1780000000, 450000000),
  c(92, 'NOT', 'Notcoin', 0.012, 7.89, 1200000000, 280000000),
  c(93, 'JASMY', 'JasmyCoin', 0.025, -2.34, 1200000000, 95000000),
  c(94, 'PENDLE', 'Pendle', 5.45, 4.56, 850000000, 120000000),
  c(95, 'FLR', 'Flare', 0.025, 1.23, 680000000, 22000000),
  c(96, 'AGIX', 'SingularityNET', 0.78, 6.78, 950000000, 85000000),
  c(97, 'KAS', 'Kaspa', 0.125, 3.45, 2950000000, 65000000),
  c(98, 'ORDI', 'ORDI', 42.50, -4.56, 890000000, 120000000),
  c(99, 'TWT', 'Trust Wallet', 1.15, 0.89, 480000000, 18000000),
  c(100, 'LEO', 'UNUS SED LEO', 5.85, 0.12, 5420000000, 2500000),
];

export const networks: CoinNetwork[] = [
  { id: 'trc20', name: 'TRC20 (Tron)', fee: '1 USDT' },
  { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 USDT' },
  { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.5 USDT' },
  { id: 'sol', name: 'Solana', fee: '0.1 USDT' },
  { id: 'polygon', name: 'Polygon', fee: '0.2 USDT' },
  { id: 'avax', name: 'Avalanche C-Chain', fee: '0.3 USDT' },
];

const multiChainNetworks: Record<string, CoinNetwork[]> = {
  usdt: [
    { id: 'trc20', name: 'TRC20 (Tron)', fee: '1 USDT' },
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 USDT' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.5 USDT' },
    { id: 'sol', name: 'Solana (SPL)', fee: '0.1 USDT' },
    { id: 'polygon', name: 'Polygon', fee: '0.2 USDT' },
    { id: 'avax', name: 'Avalanche C-Chain', fee: '0.3 USDT' },
  ],
  usdc: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 USDC' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.5 USDC' },
    { id: 'sol', name: 'Solana (SPL)', fee: '0.1 USDC' },
    { id: 'polygon', name: 'Polygon', fee: '0.2 USDC' },
    { id: 'avax', name: 'Avalanche C-Chain', fee: '0.3 USDC' },
  ],
  dai: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 DAI' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.5 DAI' },
    { id: 'polygon', name: 'Polygon', fee: '0.2 DAI' },
  ],
  shib: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '500000 SHIB' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '50000 SHIB' },
  ],
  link: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '0.5 LINK' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.05 LINK' },
  ],
  uni: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '0.5 UNI' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.05 UNI' },
    { id: 'polygon', name: 'Polygon', fee: '0.02 UNI' },
  ],
  matic: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 MATIC' },
    { id: 'polygon', name: 'Polygon', fee: '0.1 MATIC' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.5 MATIC' },
  ],
  aave: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '0.1 AAVE' },
    { id: 'polygon', name: 'Polygon', fee: '0.01 AAVE' },
  ],
  grt: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '10 GRT' },
    { id: 'polygon', name: 'Polygon', fee: '1 GRT' },
  ],
  sand: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 SAND' },
    { id: 'polygon', name: 'Polygon', fee: '0.5 SAND' },
  ],
  mana: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 MANA' },
    { id: 'polygon', name: 'Polygon', fee: '0.5 MANA' },
  ],
  enj: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 ENJ' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.5 ENJ' },
  ],
  bat: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '10 BAT' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '1 BAT' },
  ],
  mkr: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '0.005 MKR' },
  ],
  comp: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '0.05 COMP' },
  ],
  snx: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '2 SNX' },
    { id: 'polygon', name: 'Polygon', fee: '0.2 SNX' },
  ],
  crv: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 CRV' },
    { id: 'polygon', name: 'Polygon', fee: '0.5 CRV' },
  ],
  ldo: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '1 LDO' },
  ],
  '1inch': [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 1INCH' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.5 1INCH' },
    { id: 'polygon', name: 'Polygon', fee: '0.5 1INCH' },
  ],
  gala: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '50 GALA' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '5 GALA' },
  ],
  ankr: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '50 ANKR' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '5 ANKR' },
  ],
  pepe: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5000000 PEPE' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '500000 PEPE' },
  ],
  floki: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '100000 FLOKI' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '10000 FLOKI' },
  ],
  cake: [
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.1 CAKE' },
  ],
  arb: [
    { id: 'arb', name: 'Arbitrum One', fee: '0.5 ARB' },
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 ARB' },
  ],
  op: [
    { id: 'optimism', name: 'Optimism', fee: '0.5 OP' },
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 OP' },
  ],
  wld: [
    { id: 'optimism', name: 'Optimism', fee: '0.5 WLD' },
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 WLD' },
  ],
  bonk: [
    { id: 'sol', name: 'Solana (SPL)', fee: '50000 BONK' },
  ],
  wif: [
    { id: 'sol', name: 'Solana (SPL)', fee: '0.1 WIF' },
  ],
  jup: [
    { id: 'sol', name: 'Solana (SPL)', fee: '0.1 JUP' },
  ],
  jto: [
    { id: 'sol', name: 'Solana (SPL)', fee: '0.1 JTO' },
  ],
  rndr: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '0.5 RNDR' },
    { id: 'sol', name: 'Solana (SPL)', fee: '0.05 RNDR' },
  ],
  fet: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '2 FET' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '0.2 FET' },
  ],
  agix: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 AGIX' },
  ],
  ocean: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 OCEAN' },
    { id: 'polygon', name: 'Polygon', fee: '0.5 OCEAN' },
  ],
  ena: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '2 ENA' },
  ],
  pendle: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '0.5 PENDLE' },
    { id: 'arb', name: 'Arbitrum One', fee: '0.05 PENDLE' },
  ],
  strk: [
    { id: 'starknet', name: 'StarkNet', fee: '0.5 STRK' },
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 STRK' },
  ],
  blur: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '5 BLUR' },
  ],
  ondo: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '2 ONDO' },
  ],
  pyth: [
    { id: 'sol', name: 'Solana (SPL)', fee: '5 PYTH' },
  ],
  not: [
    { id: 'ton', name: 'TON', fee: '10 NOT' },
  ],
  jasmy: [
    { id: 'erc20', name: 'ERC20 (Ethereum)', fee: '50 JASMY' },
    { id: 'bep20', name: 'BEP20 (BSC)', fee: '5 JASMY' },
  ],
};

export function getCoinNetworks(coinId: string): CoinNetwork[] {
  return multiChainNetworks[coinId] || [];
}

export function coinHasNetworks(coinId: string): boolean {
  return (multiChainNetworks[coinId]?.length ?? 0) > 0;
}
