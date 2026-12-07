import { DisplayToken, SupportedBlockchain, SupportedToken } from "@/types/crypto";

// Helper to construct logo URL from Token media or fallback to symbol-based static asset
export const CryptoLogo = (symbol: string, tokenMediaUrl?: string): string => {
    return tokenMediaUrl || `https://cdn.openxswitch.com/public/logos/svg/${symbol.toLowerCase()}.svg`;
};

// Helper function to create individual Coin object
const c = (rank: number, sym: string, name: string, logoUrl?: string, chains?: SupportedBlockchain[]): DisplayToken => ({
    id: sym.toLowerCase(),
    symbol: sym,
    name,
    logo: CryptoLogo(sym, logoUrl),
    chains: chains
});

// Function to convert your Token[] API response to topCoins format
export function convertTokensToDisplayTokens(tokens: SupportedToken[]): DisplayToken[] {
    return tokens.map((token, index) =>
        c(index + 1, token.symbol, token.name, token.media?.url, token?.blockchains)
    );
}
