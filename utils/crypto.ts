// Helper to construct logo URL from Token media or fallback to symbol-based static asset
export const CryptoLogo = (symbol: string, tokenMediaUrl?: string): string => {
    return tokenMediaUrl || `https://cdn.openxswitch.com/public/logos/svg/${symbol.toLowerCase()}.svg`;
};
