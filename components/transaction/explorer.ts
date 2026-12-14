/**
 * The block explorer link for an on-chain transaction. Pure, no imports.
 *
 * The chain comes from the stored slug ("bsc"), never from the display name (B96). The server sends its own
 * `explorerUrl`, and it is used when it is a link to the right explorer for that chain. The server falls back to
 * Etherscan for a chain it does not know, which would send a customer to the wrong chain: for a chain not listed here
 * there is no link, and the screen shows the hash to copy instead.
 */

export type ChainFamily = 'bsc' | 'ethereum' | 'polygon' | 'tron' | 'solana' | 'bitcoin';

interface Explorer {
  name: string;
  /** What every link to this explorer starts with. */
  base: string;
  /** The link for one transaction. */
  link: (hash: string) => string;
}

const EXPLORERS: Record<ChainFamily, Explorer> = {
  bsc: { name: 'BscScan', base: 'https://bscscan.com/tx/', link: (hash) => `https://bscscan.com/tx/${hash}` },
  ethereum: { name: 'Etherscan', base: 'https://etherscan.io/tx/', link: (hash) => `https://etherscan.io/tx/${hash}` },
  polygon: { name: 'PolygonScan', base: 'https://polygonscan.com/tx/', link: (hash) => `https://polygonscan.com/tx/${hash}` },
  tron: { name: 'Tronscan', base: 'https://tronscan.org/#/transaction/', link: (hash) => `https://tronscan.org/#/transaction/${hash}` },
  solana: { name: 'Solscan', base: 'https://solscan.io/tx/', link: (hash) => `https://solscan.io/tx/${hash}` },
  bitcoin: { name: 'mempool.space', base: 'https://mempool.space/tx/', link: (hash) => `https://mempool.space/tx/${hash}` },
};

/** The same order the server reads a chain in, so the two never disagree about one. */
export function chainFamily(slug: string): ChainFamily | null {
  const chain = slug.trim().toLowerCase();
  if (chain.includes('bsc') || chain.includes('binance')) return 'bsc';
  if (chain.includes('eth')) return 'ethereum';
  if (chain.includes('polygon') || chain.includes('matic')) return 'polygon';
  if (chain.includes('tron') || chain.includes('trx')) return 'tron';
  if (chain.includes('sol')) return 'solana';
  if (chain.includes('btc') || chain.includes('bitcoin')) return 'bitcoin';
  return null;
}

/** A hash is hex, base58 or base64url text: nothing that could change the shape of a link. */
const SAFE_HASH = /^[A-Za-z0-9_-]{8,128}$/;

export interface Explorable {
  /** The stored chain slug. */
  blockchain: string;
  txHash: string | null;
  /** The server's own link. */
  explorerUrl: string | null;
}

export interface ExplorerLink {
  url: string;
  /** "BscScan", for the button: "View on BscScan". */
  name: string;
}

export function explorerLink(tx: Explorable): ExplorerLink | null {
  const hash = tx.txHash?.trim() ?? '';
  if (!SAFE_HASH.test(hash)) return null;
  const family = chainFamily(tx.blockchain);
  if (!family) return null;
  const explorer = EXPLORERS[family];
  // The server's link is used when it is for this chain's explorer; anything else is rebuilt from the hash
  const server = tx.explorerUrl?.trim() ?? '';
  const url = server.startsWith(explorer.base) ? server : explorer.link(hash);
  return { url, name: explorer.name };
}
