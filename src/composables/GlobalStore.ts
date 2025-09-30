import { Account, getAddressFromWif, Token, Transaction, TransactionData } from '@/phantasma-sdk-ts';
import { defineStore } from 'pinia';
import { usePhantasmaAPI } from '@/composables/usePhantasmaAPI';
import { currenciesMap } from '@/utils/currencies';
import { Storage } from '@ionic/storage';
import WIF from 'wif';
import * as CryptoJS from 'crypto-js';
import packageJson from '../../package.json';
import { hex2ascii } from 'phantasma-sdk-ts';
import { setPrimaryColor, showToastError } from '@/utils/ui';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

function stringtoHex(str: string): string {
    return Array.from(str)
        .map(c => c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('');
}

// Use Vite's import.meta.env or hardcode the version if not available
export const ECM_VERSION = packageJson.version || '0.0.0';
export const ECM_PAYLOAD = stringtoHex(`ECM-${ECM_VERSION}`);

console.log('ECM_PAYLOAD', ECM_PAYLOAD, hex2ascii(ECM_PAYLOAD));

export interface TxArgsData {
    nexus: string;
    chain: string;
    script: string;
    payload: string;
}

export interface WalletAccount {
    address: string;
    name: string;
    ethAddress?: string;
    neoAddress?: string;
    bscAddress?: string;
    type: string;
    wif?: string;
    encKey?: string;
    color?: string;
}

export const phantasmaAPI = usePhantasmaAPI();

let _tokens: Token[] = [];

export function getToken(symbol: string) {
    return _tokens.find(t => t.symbol == symbol);
}

export function isNFT(symbol: string) {
    const token = getToken(symbol);
    return token && token.flags && !token.flags.includes('Fungible');
}

export function isFungible(symbol: string) {
    return !isNFT(symbol);
}

export function decimals(symbol: string): number {
    const token = getToken(symbol);
    if (token) return token.decimals;

    const defaultDecimals = 0;
    const tokenDecimals: Record<string, number> = {
        KCAL: 10,
        SOUL: 8,
        NEO: 0,
        GAS: 8,
        GOATI: 3,
        ETH: 18,
        MKNI: 0,
        DYT: 18,
        MUU: 18,
        DANK: 18,
        USDC: 6,
        BNB: 18,
        BUSD: 18,
        GM: 8,
        WNDR: 8,
        NKTR: 8,
    };

    return tokenDecimals[symbol] ?? defaultDecimals;
}

function isWifValidForAccount(wif: string, address: string): boolean {
    try {
        return (address && address.startsWith('S')) || address === getAddressFromWif(wif);
    } catch {
        return false;
    }
}

export interface IGlobalSettings {
    nexus: string;
    currentAddress?: string;
    theme: 'light' | 'dark';
    hints: Record<string, boolean>;
}

type AccountData = Account & { fetchTimestamp?: Date };

interface GlobalState {
    curAccountIdx: number;
    accounts: WalletAccount[];
    tokens: any[]; // Adjust type as needed
    accountData: Record<string, AccountData>; // key is address@nexus
    accountTransactions: Record<string, TransactionData[]>; // Adjust type as needed
    currenciesRate: any; // Adjust type as needed
    currency: string;
    currencySymbol: string;
    isLoading: boolean;
    error: string | null;
    nexus: string;
    hasLoaded: boolean;
    settings: IGlobalSettings;
    isFetching: boolean;
    isFetchingTransactions: boolean;
    isSendingTx: boolean;
}

function getRate(symbol: string, currenciesRate: any, currency: string): number {
    const curSym = currency.toLowerCase();
    try {
        if (symbol.toLowerCase() === 'goati') {
            return 0.1;
        }

        const key = currenciesMap[symbol.toLowerCase()];
        if (key && currenciesRate[key]) {
            return currenciesRate[key][curSym];
        }
    } catch {
        console.log('Error getting rates for ' + symbol + ' in ' + curSym);
    }
    return 0;
}

let lastFetchRatesDate = 0;

const storage = new Storage();

export const useGlobalStore = defineStore('global', {
    state: (): GlobalState => ({
        curAccountIdx: -1,
        accounts: [],
        tokens: [],
        accountTransactions: {},
        accountData: {},
        currenciesRate: [],
        isLoading: false,
        error: null,
        currency: 'usd',
        currencySymbol: '$',
        nexus: 'mainnet',
        hasLoaded: false,
        settings: {
            theme: 'light',
            nexus: 'MainNet',
            hints: {},
        },
        isFetching: false,
        isFetchingTransactions: false,
        isSendingTx: false,
    }),
    actions: {
        async init() {
            console.log('global store init');
            let startTime = performance.now();
            await storage.create();
            console.log('stoarge creation took.... ', performance.now() - startTime, 'ms');
            try {
                startTime = performance.now();
                const settings = JSON.parse(await storage.get('settings')) ?? this.settings;
                this.settings = settings;
                if (settings.theme) this.setTheme(settings.theme || 'light', false);
                const nexus = settings.nexus || 'MainNet';
                console.log('loaded nexus', nexus);
                this.setNexus(nexus, false);
                this.tokens = JSON.parse(await storage.get('tokens')) ?? [];
                this.accountTransactions = JSON.parse(await storage.get('accountTransactions')) ?? {};
                this.accountData = JSON.parse(await storage.get('accountData')) ?? {};
                // convert fetchTimestamp strings back to Date objects
                if (this.accountData) {
                    Object.values(this.accountData).forEach((account: any) => {
                        if (account.fetchTimestamp && typeof account.fetchTimestamp === 'string') {
                            account.fetchTimestamp = new Date(account.fetchTimestamp);
                        }
                    });
                }
                this.accounts = JSON.parse(await storage.get('accounts')) ?? [];
                const rates = JSON.parse(await storage.get('rates')) ?? {};

                console.log('current address before', this.currentAddress);
                if (!this.currentAddress || this.currentAddress == '') {
                    console.log('no current address set, setting to first account if any');
                    this.settings.currentAddress = this.accounts.length > 0 ? this.accounts[0].address : '';
                }
                console.log('current address after', this.currentAddress);

                // load cached rates and def currency
                if (rates.currenciesRate) {
                    this.currenciesRate = rates.currenciesRate;
                    this.currency = rates.currency || 'usd';
                    this.currencySymbol = rates.currencySymbol || '$';
                    lastFetchRatesDate = rates.lastFetchRatesDate || 0;
                }

                // set curAccountIdx from current address
                const curAccIdx = this.accounts.findIndex(a => a.address == this.currentAddress);
                if (curAccIdx > -1) {
                    this.curAccountIdx = curAccIdx;
                } else if (this.accounts.length > 0) {
                    this.curAccountIdx = 0;
                }

                if (this.accounts.length > 0) {
                    const accountColor = this.accounts[this.curAccountIdx]?.color || '#3880ff'; /* default Ionic primary color */
                    setPrimaryColor(accountColor);
                }

                console.log('storage loading time took.... ', performance.now() - startTime, 'ms');
                console.log('loaded current address', this.currentAddress);

                this.hasLoaded = true;

                this.fetchRates();
                this.fetchAll();

                console.log('global store init done in', performance.now() - startTime, 'ms');
            } catch (err) {
                console.error('error while loading from storage', err);
            }
        },
        saveSettings() {
            storage.set('settings', JSON.stringify(this.settings));
        },
        setNexus(nexus: string, save = true) {
            const needsRefresh = this.nexus != nexus;
            this.nexus = nexus;
            this.settings.nexus = nexus;
            phantasmaAPI.setNexus(nexus);
            if (needsRefresh && save) {
                this.fetchAccount();
                this.fetchTransactions();
            }
            if (save) this.saveSettings();
        },
        setTheme(theme: 'light' | 'dark', save = true) {
            this.settings.theme = theme;
            const isDarkTheme = theme == 'dark';
            document.documentElement.classList.toggle('ion-palette-dark', isDarkTheme);
            try {
                if (Capacitor.isNativePlatform()) StatusBar.setStyle({ style: isDarkTheme ? Style.Dark : Style.Light });
            } catch (err) {
                console.error('Error setting status bar style:', err);
            }
            if (save) this.saveSettings();
        },
        setAccountData(account: Account) {
            this.accountData[account.address + '@' + this.nexus] = account;
            storage.set('accountData', JSON.stringify(this.accountData));
        },
        updateAccountColor(address: string, color: string) {
            const account = this.accounts.find(a => a.address == address);
            if (account) {
                account.color = color;
                storage.set('accounts', JSON.stringify(this.accounts));
            }
        },
        setCurrentAddress(address: string) {
            // Check if the address is valid and exists in the accounts array
            if (this.accounts.length > 0) {
                const curAccIdx = this.accounts.findIndex(a => a.address == address);
                if (curAccIdx > -1) {
                    this.curAccountIdx = curAccIdx;
                    this.settings.currentAddress = address;
                    this.saveSettings();
                    setPrimaryColor(this.accounts[curAccIdx].color || '#3880ff' /* default Ionic primary color */);
                }
            }
        },
        async fetchAll() {
            this.isLoading = true;
            this.error = null;
            try {
                // Fetch account, tokens, and rates concurrently
                await Promise.all([
                    this.fetchAccount(),
                    this.fetchTokens(),
                    // this.fetchRates()
                ]);
            } catch (error) {
                console.error('Error fetching data:', error);
                this.error = 'Failed to fetch data';
            } finally {
                this.isLoading = false;
                this.fetchTransactions();
            }
        },
        async fetchAccount() {
            this.isFetching = true;
            try {
                const currentAddress = this.settings.currentAddress;
                if (!currentAddress || currentAddress == '') {
                    console.log('No current address set, skipping fetchAccount');
                    return null;
                }
                const accountData: AccountData = await phantasmaAPI.getAccount(currentAddress);
                accountData.fetchTimestamp = new Date();
                if (this.isAccountValid && accountData) this.setAccountData(accountData);
                return accountData;
            } catch (error) {
                console.error('Failed to fetch account:', error);
                showToastError('Failed to fetch account: ' + (error as Error).message);
                return null;
            } finally {
                this.isFetching = false;
            }
        },
        async fetchTransactions() {
            try {
                this.isFetchingTransactions = true;
                const currentAddress = this.settings.currentAddress;
                if (!currentAddress || currentAddress == '') {
                    console.log('No current address set, skipping fetchTransactions');
                    return;
                }
                const res = await phantasmaAPI.api.getAddressTransactions(currentAddress, 1, 20);
                if (res.result.txs) this.accountTransactions[this.currentAddress + '@' + this.nexus] = res.result.txs;
                storage.set('accountTransactions', JSON.stringify(this.accountTransactions));
            } catch (error) {
                console.error('Failed to fetch account txs:', error);
                showToastError('Failed to fetch account transactions: ' + (error as Error).message);
            } finally {
                this.isFetchingTransactions = false;
            }
        },
        async fetchTokens() {
            try {
                const tokens = await phantasmaAPI.getTokens();
                if (tokens) {
                    _tokens = tokens;
                    this.tokens = tokens;
                    storage.set('tokens', JSON.stringify(this.tokens));
                }
            } catch (error) {
                console.error('Failed to fetch tokens:', error);
                return null;
            }
        },
        async fetchRates() {
            if (Date.now() - lastFetchRatesDate < 10 * 60 * 1000) {
                console.log('Using cache currency rates');
                return; // Use cached rates if less than 10 minutes old
            }
            const queryParams = Object.values(currenciesMap).map(encodeURIComponent).join('%2C');

            console.log('Fetching rates for: ', queryParams);
            const res = await fetch(
                'https://api.coingecko.com/api/v3/simple/price?ids=' +
                    queryParams +
                    '&vs_currencies=usd%2Ceur%2Cgbp%2Cjpy%2Ccad%2Caud%2Ccny%2Crub'
            );
            console.log('Response from rates fetch: ', res);
            const resJson = await res.json();
            this.currenciesRate = resJson;
            console.log('Rates fetched', resJson);
            lastFetchRatesDate = Date.now();
            storage.set(
                'rates',
                JSON.stringify({
                    currenciesRate: resJson,
                    currency: this.currency,
                    currencySymbol: this.currencySymbol,
                    lastFetchRatesDate: Date.now(),
                })
            );
        },
        getRate(symbol: string): number {
            const currency = this.currency || 'usd';
            return getRate(symbol, this.currenciesRate, currency);
        },
        getCurAccountWif(): string | null {
            if (this.curAccountIdx < 0 || this.curAccountIdx >= this.accounts.length || !this.accounts[this.curAccountIdx]) {
                return null;
            }
            const account = this.accounts[this.curAccountIdx];
            if (account.type === 'wif') {
                return account.wif || null;
            }
            return null;
        },
        getCurAccountWifFromPass(password: string): string | null {
            if (this.curAccountIdx < 0 || this.curAccountIdx >= this.accounts.length || !this.accounts[this.curAccountIdx]) {
                return null;
            }
            const account = this.accounts[this.curAccountIdx];
            console.log('account', account, 'password', password);
            if (account.type === 'encKey') {
                if (!account.encKey) return null;
                const hex = CryptoJS.AES.decrypt(account.encKey, password).toString();
                if (!hex || hex.length < 2) {
                    console.error('Decryption failed or returned empty hex');
                    return null;
                }
                let wif = '';
                for (let i = 0; i < hex.length && hex.substr(i, 2) !== '00'; i += 2)
                    wif += String.fromCharCode(parseInt(hex.substr(i, 2), 16));

                if (isWifValidForAccount(wif, account.address)) {
                    return wif;
                }
            } else if (account.type === 'wif') {
                return account.wif || null;
            }
            return null;
        },
        async signTx(txdata: TxArgsData, wif: string): Promise<string> {
            const account = this.account;
            if (!account) throw new Error('Error not valid');

            const dt = new Date();
            dt.setMinutes(dt.getMinutes() + 5);
            const tx = new Transaction(
                txdata.nexus && txdata.nexus != '' ? txdata.nexus : this.nexus,
                txdata.chain,
                txdata.script,
                dt,
                txdata.payload
            );
            try {
                tx.sign(wif);
                const hash = await phantasmaAPI.api.sendRawTransaction(tx.ToStringEncoded(true));
                console.log('Returned from sendRawTransaction with res: ', hash);
                return hash;
            } catch (err) {
                console.error('Error in signTx: ', err);
                throw err;
            } finally {
            }
        },
        async signTxWithPassword(txdata: TxArgsData, address: string, password: string) {
            const account = this.accounts.find(a => a.address == address);
            if (!account) throw new Error('Error no account');

            let wif = '';
            if (password == '') {
                if (account.wif) wif = account.wif;
            } else {
                if (!account.encKey) throw new Error('Error no encrypted key');

                const hex = CryptoJS.AES.decrypt(account.encKey, password).toString();
                for (let i = 0; i < hex.length && hex.substr(i, 2) !== '00'; i += 2)
                    wif += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
            }

            if (!isWifValidForAccount(wif, address)) throw new Error('Error no password match');

            return await this.signTx(txdata, wif);
        },
        async addAccountWithHex(hex: string, password: string): Promise<void> {
            const pk = Buffer.from(hex, 'hex');
            const wif = WIF.encode(128, pk, true);
            const address = getAddressFromWif(wif);
            const accountData = await phantasmaAPI.getAccount(address);
            const matchAccount = this.accounts.filter(a => a.address == accountData?.address);
            const alreadyExisting = matchAccount.length > 0 ? true : false;

            if (alreadyExisting) {
                const existingAccount = matchAccount[0];
                if (existingAccount.type !== 'encKey' && existingAccount.type !== 'wif') {
                    this.accounts = this.accounts.filter(a => a.address !== accountData?.address);
                }
            }

            const hasPass = password != null && password != '';
            if (hasPass && !alreadyExisting) {
                const encKey = CryptoJS.AES.encrypt(wif, password).toString();
                this.accounts.push({
                    address: address,
                    type: 'encKey',
                    encKey,
                    name: accountData?.name ?? '',
                });
            } else if (!alreadyExisting) {
                this.accounts.push({
                    address: address,
                    type: 'wif',
                    wif,
                    name: accountData?.name ?? '',
                });
            }

            if (accountData) {
                this.setAccountData(accountData);
                this.setCurrentAddress(address);
            }
            storage.set('accounts', JSON.stringify(this.accounts));
        },
        async addReadOnlyAccount(addressOrName: string): Promise<void> {
            let address = addressOrName;
            if (!(address.startsWith('P') || address.startsWith('S')) || address.length != 47) {
                address = await phantasmaAPI.api.lookUpName(address);
                if ((address as any).error) throw new Error('Wallet name not found');
            }

            // check if already exists
            const matchAccount = this.accounts.filter(a => a.address == address);
            const alreadyExisting = matchAccount.length > 0 ? true : false;
            if (alreadyExisting) {
                this.setCurrentAddress(address);
                return;
            }
            // fetch account data
            const accountData = await phantasmaAPI.getAccount(address);
            if (accountData) {
                this.accounts.push({
                    address: address,
                    type: 'readonly',
                    name: accountData.name,
                });
                storage.set('accounts', JSON.stringify(this.accounts));
                this.setAccountData(accountData);
                this.setCurrentAddress(address);
            }
        },
        accountIsReadOnly(address: string | undefined): boolean {
            if (!address && address == '') return true;
            const matchAccount = this.accounts.filter(a => a.address == address);
            const alreadyExisting = matchAccount.length > 0 ? true : false;
            if (alreadyExisting) {
                return matchAccount[0].type == 'readonly';
            }
            return false;
        },
        async removeAccount(address: string): Promise<void> {
            const matchAccount = this.accounts.filter(a => a.address == address);
            const alreadyExisting = matchAccount.length > 0 ? true : false;
            if (alreadyExisting) {
                this.accounts = this.accounts.filter(a => a.address !== address);
                storage.set('accounts', JSON.stringify(this.accounts));
                // remove for all nexus
                Object.keys(this.accountData).forEach(key => {
                    if (key.startsWith(address + '@')) {
                        delete this.accountData[key];
                    }
                });
                storage.set('accountData', JSON.stringify(this.accountData));
            }
        },
        async warmupAllAccountsData() {
            // fetch account data for all accounts if not fetched in last 5 minutes
            for (const a of this.accounts) {
                await new Promise(resolve => setTimeout(resolve, 2000)); // wait 2 seconds between each fetch to avoid rate limits
                const key = a.address + '@' + this.nexus;
                const accData = this.accountData[key];
                if (
                    !accData ||
                    (accData && accData.fetchTimestamp && new Date().getTime() - accData.fetchTimestamp.getTime() > 5 * 60 * 1000)
                ) {
                    const accountData = await phantasmaAPI.getAccount(a.address);
                    if (this.isAccountValid && accountData) this.setAccountData(accountData);
                }
            }
        },
    },
    getters: {
        currentAddress: state => state.settings.currentAddress!,
        account: state => {
            if (state.curAccountIdx > -1 && state.curAccountIdx < state.accounts.length)
                return state.accountData[state.accounts[state.curAccountIdx].address + '@' + state.nexus];

            if (state.accounts.length > 0) return state.accountData[state.accounts[0].address + '@' + state.nexus];

            return null;
        },
        isAccountValid: state => state.curAccountIdx > -1 && state.curAccountIdx < state.accounts.length,
        allAccounts: (state): Account[] =>
            state.accounts.map(
                a =>
                    state.accountData[a.address + '@' + state.nexus] ?? {
                        address: a.address,
                        name: a.name,
                    }
            ),
        transactions: state =>
            state.settings.currentAddress ? (state.accountTransactions[state.settings.currentAddress + '@' + state.nexus] ?? []) : [],
    },
});
