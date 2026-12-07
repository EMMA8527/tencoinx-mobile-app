
export interface TokenMedia {
    url: string;
    type: string;
}

export interface NativeCurrency {
    name: string;
    symbol: string;
    decimals: number;
}

export interface BlockchainOnchain {
    protocol: string;
    chainId: number;
}

export interface SupportedBlockchain {
    slug: string;
    name: string;
    symbol: string;
    decimals: number;
    onchain: BlockchainOnchain;
    nativeCurrency: NativeCurrency;
    isTestnet: boolean;
    standards: string[];
    media: TokenMedia;
    blockExplorer: string;
}

export interface SupportedToken {
    name: string;
    symbol: string;
    decimals: number;
    isNative: boolean;
    standards: string[];
    media: TokenMedia;
    features: string[] | any[];
    blockchains: SupportedBlockchain[];
}

export interface SupportedTokenListApiResponse {
    success: boolean;
    data: SupportedToken[];
    totalPage: number;
    pageNo: number;
    pageLimit: number;
}

export interface DisplayToken {
    id: string;
    symbol: string;
    name: string;
    logo: string;
    chains?: SupportedBlockchain[];
}

export interface CryptoWalletAsset {
    tokenName: string;
    tokenSymbol: string;
    balance: string;
    balanceInUsd: string;
}

export interface TradeAssetBlockchain {
    blockchain: string;
    displayName: string;
}

export interface TradeAsset {
    symbol: string;
    name: string;
    decimals: number;
    logoUrl?: string | null;
    blockchains: TradeAssetBlockchain[];
}

/** Network fee estimate for a crypto withdrawal; the fee comes out of the amount sent. */
export interface CryptoWithdrawFeeEstimate {
    token: string;
    chain: string;
    amount: number;
    fee: number;
    feeToken: string;
    feeInUsd: number;
    receiveAmount: number;
    totalDeduction: number;
}

export interface CryptoWithdrawableAsset {
    symbol: string;
    name: string;
    decimals: number;
    blockchains: {
        name: string;
        balance: string;
    }[];
}
