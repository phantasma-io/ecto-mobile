import { decimals } from '@/composables/GlobalStore';
import { Balance } from 'phantasma-sdk-ts';

export const getAssetIcon = (symbol: string) => {
    const sym = symbol.toLowerCase();
    if (isNewLogo(sym)) return `assets/default.png`;
    return `assets/${sym}.png`;
};

export const isNewLogo = (symbol: string) => {
    const includedLogos = [
        'brc',
        'crown',
        'dai',
        'dank',
        'dyt',
        'eth',
        'game',
        'gas',
        'gfest',
        'ghost',
        'goati',
        'kcal',
        'mkni',
        'muu',
        'neo',
        'soul',
        'ttrs',
        'usdc',
        'usdt',
        'sem',
        'snft',
        'bnb',
        'busd',
        'gm',
        'wdnr',
        'nktr',
        'wags',
    ];
    return !includedLogos.includes(symbol);
};

export const getAmount = (balance: Balance) => {
    return formatBalance(balance.amount, balance.decimals, balance.symbol == 'ETH' || balance.symbol == 'BNB' ? 3 : 2);
};

export const formatBalance = (amount: string, decimals: number, decimalsToShow = 2): string => {
    if (decimals == 0) return formatNumber(amount);
    while (amount.length < decimals + 1) amount = '0' + amount;

    const intPart = amount.substring(0, amount.length - decimals);
    const decimalPart = amount.substring(amount.length - decimals, amount.length);
    if (parseInt(decimalPart) == 0) return formatNumber(intPart);
    if (decimals == 18) decimalsToShow = 3;
    if (intPart == '0') {
        ++decimalsToShow;
        if (decimalPart.startsWith('0')) ++decimalsToShow;
        if (decimalPart.startsWith('00')) ++decimalsToShow;
    }

    return formatNumber(intPart) + '.' + (decimalPart.length >= decimalsToShow ? decimalPart.substring(0, decimalsToShow) : decimalPart);
};

export const formatNumber = (num: any) => {
    // return num.toString().replace(/(\d)(?=(\d{3})+(?!\d))/g, "$1 ");
    return Number(num).toLocaleString('en-US');
};

export function formatAddress(addr: string) {
    return addr.substring(0, 6) + '..' + addr.substring(addr.length - 6, addr.length);
}

export function formatSymbol(amount: string, symbol: string): string {
    return formatBalance(amount, decimals(symbol)) + ' ' + symbol;
}
