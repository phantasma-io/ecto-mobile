export const currenciesMap: Record<string, string> = {
    soul: 'phantasma',
    kcal: 'phantasma-energy',
    neo: 'neo',
    gas: 'gas',
    usdt: 'tether',
    dai: 'dai',
    eth: 'ethereum',
    dyt: 'dynamite',
    dank: 'mu-dank',
    // goati: "goati",
    usdc: 'usd-coin',
    bnb: 'binancecoin',
    busd: 'binance-usd',
};

export const fiatCurrenciesMap: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CAD: 'C$',
    AUD: 'A$',
    CNY: '¥',
    RUB: '₽',
};

export function getFiatCurrencies() {
    return Object.keys(fiatCurrenciesMap).map(i => {
        return { key: i, symbol: fiatCurrenciesMap[i] };
    });
}
