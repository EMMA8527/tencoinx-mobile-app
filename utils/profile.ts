
export function isNameMatch(a: string, b: string): boolean {
    const wordsA = new Set(a.toLowerCase().trim().split(/\s+/));
    const wordsB = new Set(b.toLowerCase().trim().split(/\s+/));

    let matches = 0;

    for (const word of wordsA) {
        if (wordsB.has(word)) matches++;
    }

    return matches >= 2;
}

