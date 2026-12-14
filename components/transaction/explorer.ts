/**
 * The block explorer link for an on-chain transaction. Pure, no imports.
 *
 * The server picks the explorer for each chain (B327), so a chain it learns needs no new app. It sends none for a chain
 * it has no explorer for, and the screen then offers the hash to copy.
 */

export interface Explorable {
  /** The stored chain slug ("bsc"), never the display name (B96). */
  blockchain: string;
  /** The server's link. */
  explorerUrl: string | null;
}

export interface ExplorerLink {
  url: string;
  /** "bscscan.com", for the button: "View on bscscan.com". */
  name: string;
}

/** The host of an https link. By pattern, because React Native's `URL` does not parse hosts reliably. */
const HTTPS_HOST = /^https:\/\/(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)\//i;

/**
 * Servers before B327 answered with Etherscan for every chain they did not know: a link to the wrong chain. Etherscan is
 * believed only for a chain named after Ethereum. Delete this once no such server is left.
 */
const isWrongFallback = (host: string, blockchain: string): boolean =>
  host === 'etherscan.io' && !blockchain.toLowerCase().includes('eth');

export function explorerLink(tx: Explorable): ExplorerLink | null {
  const url = tx.explorerUrl?.trim() ?? '';
  const host = HTTPS_HOST.exec(url)?.[1]?.toLowerCase();
  return host === undefined || isWrongFallback(host, tx.blockchain) ? null : { url, name: host };
}
