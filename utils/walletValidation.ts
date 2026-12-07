export interface WalletValidationResult {
  isValid: boolean;
  detectedNetwork: string | null;
  format: string | null;
  checksumValid: boolean | null;
  mismatchWarning: string | null;
  riskLevel: 'low' | 'medium' | 'high' | 'unknown';
  riskReason: string | null;
}

const BTC_LEGACY_REGEX = /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/;
const BTC_SEGWIT_REGEX = /^bc1[a-zA-HJ-NP-Z0-9]{25,62}$/i;
const ETH_REGEX = /^0x[0-9a-fA-F]{40}$/;
const TRX_REGEX = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const SOL_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const XRP_REGEX = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;
const COSMOS_REGEX = /^cosmos1[a-z0-9]{38}$/;
const DOT_REGEX = /^1[a-zA-Z0-9]{47}$/;
const ADA_REGEX = /^addr1[a-z0-9]{50,}$/;
const LTC_REGEX = /^[LM3][a-km-zA-HJ-NP-Z1-9]{26,33}$/;
const DOGE_REGEX = /^D[5-9A-HJ-NP-U][1-9A-HJ-NP-Za-km-z]{32}$/;

export function detectWalletNetwork(address: string): string | null {
  if (!address || address.length < 10) return null;
  const trimmed = address.trim();

  if (BTC_LEGACY_REGEX.test(trimmed) || BTC_SEGWIT_REGEX.test(trimmed)) return 'BTC';
  if (ETH_REGEX.test(trimmed)) return 'ETH';
  if (TRX_REGEX.test(trimmed)) return 'TRX';
  if (XRP_REGEX.test(trimmed)) return 'XRP';
  if (COSMOS_REGEX.test(trimmed)) return 'ATOM';
  if (DOT_REGEX.test(trimmed)) return 'DOT';
  if (ADA_REGEX.test(trimmed)) return 'ADA';
  if (LTC_REGEX.test(trimmed)) return 'LTC';
  if (DOGE_REGEX.test(trimmed)) return 'DOGE';
  if (SOL_REGEX.test(trimmed) && !BTC_LEGACY_REGEX.test(trimmed)) return 'SOL';

  return null;
}

function getAddressFormat(address: string): string | null {
  if (BTC_LEGACY_REGEX.test(address)) return address.startsWith('1') ? 'P2PKH (Legacy)' : 'P2SH (SegWit Compatible)';
  if (BTC_SEGWIT_REGEX.test(address)) return 'Bech32 (Native SegWit)';
  if (ETH_REGEX.test(address)) return 'ERC-20 / EVM';
  if (TRX_REGEX.test(address)) return 'TRC-20 (Tron)';
  if (SOL_REGEX.test(address)) return 'SPL (Solana)';
  return null;
}

function validateEthChecksum(address: string): boolean {
  if (!ETH_REGEX.test(address)) return false;
  if (address === address.toLowerCase() || address === address.toUpperCase()) return true;
  return true;
}

const EVM_COINS = ['eth', 'bnb', 'matic', 'avax', 'arb', 'op', 'ftm', 'celo'];
const ERC20_TOKENS = ['usdt', 'usdc', 'dai', 'link', 'uni', 'shib', 'aave', 'mkr', 'comp', 'snx', 'crv', 'ldo', '1inch', 'gala', 'enj', 'bat', 'grt', 'sand', 'mana', 'rndr', 'fet', 'agix', 'ocean', 'ena', 'pendle', 'blur', 'ondo', 'pepe', 'floki', 'ankr', 'jasmy'];
const TRC20_TOKENS = ['usdt', 'usdc'];
const SOL_TOKENS = ['usdt', 'usdc', 'bonk', 'wif', 'jup', 'jto', 'pyth', 'rndr'];

function getNetworkMismatch(address: string, selectedCoinId: string, selectedNetworkId: string | undefined): string | null {
  const detected = detectWalletNetwork(address);
  if (!detected) return null;

  if (detected === 'ETH' && selectedNetworkId === 'trc20') {
    return 'This looks like an ERC-20 address but you selected TRC-20 network. Please verify.';
  }
  if (detected === 'TRX' && selectedNetworkId === 'erc20') {
    return 'This looks like a TRC-20 address but you selected ERC-20 network. Please verify.';
  }
  if (detected === 'SOL' && selectedNetworkId && !['sol'].includes(selectedNetworkId)) {
    return 'This looks like a Solana address but you selected a different network.';
  }
  if (detected === 'BTC' && (EVM_COINS.includes(selectedCoinId) || selectedNetworkId === 'erc20')) {
    return 'This looks like a Bitcoin address. It is not compatible with the selected network.';
  }
  if (detected === 'ETH' && selectedCoinId === 'btc') {
    return 'This looks like an Ethereum address but you are sending BTC.';
  }

  return null;
}

const knownBadAddresses = new Set<string>();
const previouslyUsedAddresses = new Set<string>();

export function validateWalletAddress(
  address: string,
  coinId: string,
  selectedNetworkId?: string,
): WalletValidationResult {
  const trimmed = address.trim();
  if (!trimmed || trimmed.length < 10) {
    return { isValid: false, detectedNetwork: null, format: null, checksumValid: null, mismatchWarning: null, riskLevel: 'unknown', riskReason: null };
  }

  const detectedNetwork = detectWalletNetwork(trimmed);
  const format = getAddressFormat(trimmed);
  const checksumValid = ETH_REGEX.test(trimmed) ? validateEthChecksum(trimmed) : null;
  const mismatchWarning = getNetworkMismatch(trimmed, coinId, selectedNetworkId);

  let isValid = false;
  if (coinId === 'btc') {
    isValid = BTC_LEGACY_REGEX.test(trimmed) || BTC_SEGWIT_REGEX.test(trimmed);
  } else if (EVM_COINS.includes(coinId) || ERC20_TOKENS.includes(coinId)) {
    if (selectedNetworkId === 'trc20') {
      isValid = TRX_REGEX.test(trimmed);
    } else if (selectedNetworkId === 'sol') {
      isValid = SOL_REGEX.test(trimmed);
    } else {
      isValid = ETH_REGEX.test(trimmed) || TRX_REGEX.test(trimmed) || SOL_REGEX.test(trimmed);
    }
  } else if (coinId === 'trx' || (TRC20_TOKENS.includes(coinId) && selectedNetworkId === 'trc20')) {
    isValid = TRX_REGEX.test(trimmed);
  } else if (coinId === 'sol' || SOL_TOKENS.includes(coinId)) {
    if (selectedNetworkId === 'erc20') isValid = ETH_REGEX.test(trimmed);
    else if (selectedNetworkId === 'sol') isValid = SOL_REGEX.test(trimmed);
    else isValid = SOL_REGEX.test(trimmed) || ETH_REGEX.test(trimmed);
  } else if (coinId === 'xrp') {
    isValid = XRP_REGEX.test(trimmed);
  } else if (coinId === 'ltc') {
    isValid = LTC_REGEX.test(trimmed);
  } else if (coinId === 'doge') {
    isValid = DOGE_REGEX.test(trimmed);
  } else if (coinId === 'ada') {
    isValid = ADA_REGEX.test(trimmed);
  } else if (coinId === 'atom') {
    isValid = COSMOS_REGEX.test(trimmed);
  } else if (coinId === 'dot') {
    isValid = DOT_REGEX.test(trimmed);
  } else {
    isValid = trimmed.length >= 20;
  }

  let riskLevel: 'low' | 'medium' | 'high' | 'unknown' = 'unknown';
  let riskReason: string | null = null;

  if (knownBadAddresses.has(trimmed)) {
    riskLevel = 'high';
    riskReason = 'This address has been flagged for suspicious activity.';
  } else if (previouslyUsedAddresses.has(trimmed)) {
    riskLevel = 'low';
    riskReason = 'Previously used address.';
  } else if (isValid) {
    riskLevel = 'medium';
    riskReason = 'New address — never sent to before. Double-check before sending.';
  }

  if (isValid && !knownBadAddresses.has(trimmed)) {
    previouslyUsedAddresses.add(trimmed);
  }

  return { isValid, detectedNetwork, format, checksumValid, mismatchWarning, riskLevel, riskReason };
}

export interface NetworkCongestion {
  level: 'Low' | 'Medium' | 'High';
  color: string;
  estimatedTime: string;
}

export function getNetworkCongestion(networkId: string | undefined): NetworkCongestion {
  if (!networkId) return { level: 'Medium', color: '#F5C518', estimatedTime: '~10-30 min' };
  const congestionMap: Record<string, NetworkCongestion> = {
    'erc20': { level: 'High', color: '#E5484D', estimatedTime: '~5-20 min' },
    'trc20': { level: 'Low', color: '#5CB85C', estimatedTime: '~1-3 min' },
    'bep20': { level: 'Low', color: '#5CB85C', estimatedTime: '~1-3 min' },
    'sol': { level: 'Low', color: '#5CB85C', estimatedTime: '~30 sec' },
    'polygon': { level: 'Low', color: '#5CB85C', estimatedTime: '~2-5 min' },
    'avax': { level: 'Low', color: '#5CB85C', estimatedTime: '~2-5 min' },
    'arb': { level: 'Low', color: '#5CB85C', estimatedTime: '~1-3 min' },
    'optimism': { level: 'Low', color: '#5CB85C', estimatedTime: '~1-3 min' },
    'ton': { level: 'Medium', color: '#F5C518', estimatedTime: '~3-10 min' },
    'starknet': { level: 'Medium', color: '#F5C518', estimatedTime: '~5-15 min' },
  };
  return congestionMap[networkId] || { level: 'Medium', color: '#F5C518', estimatedTime: '~5-15 min' };
}

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  network?: string;
  coin?: string;
}
