import { ref } from 'vue';
import { PhantasmaAPI, Account, Token, Transaction } from '@/phantasma-sdk-ts';

export function usePhantasmaAPI() {
    const api = new PhantasmaAPI('https://pharpc1.phantasma.info/rpc', undefined as any, 'none');
    const nexus = ref('MainNet');
    const isLoading = ref(false);
    const error = ref<string | null>(null);

    console.log('PhantasmaAPI initialized with RPC host:', api.host);
    console.log('PhantasmaAPI initialized with nexus:', api.getNexus());

    const setNexus = (newNexus: string) => {
        console.log('Setting nexus to:', newNexus);
        nexus.value = newNexus;
        if (nexus.value.toLowerCase() === 'testnet') {
            console.log('Setting RPC host to testnet');
            api.setRpcHost('https://testnet.phantasma.info/rpc');
        } else if (nexus.value.toLowerCase() === 'mainnet') {
            console.log('Setting RPC host to mainnet');
            api.setRpcHost('https://pharpc1.phantasma.info/rpc');
        }
        // Set the API nexus to the new one
        api.setNexus(newNexus);
    };

    const getAccount = async (address: string): Promise<Account> => {
        isLoading.value = true;
        error.value = null;
        try {
            const account = await api.getAccount(address);
            // make sure SOUL and KCAL are first
            account.balances = account.balances.sort((a, b) => {
                if (a.symbol == 'SOUL') return -1;
                if (b.symbol == 'SOUL') return 1;
                if (a.symbol == 'KCAL') return -1;
                if (b.symbol == 'KCAL') return 1;
                return 0;
            });

            return account;
        } catch (err) {
            error.value = `Failed to fetch account: ${(err as Error).message}`;
            throw err;
        } finally {
            isLoading.value = false;
        }
    };

    const getTokens = async (): Promise<Token[] | null> => {
        isLoading.value = true;
        error.value = null;
        try {
            const tokens = await api.getTokens();
            return tokens;
        } catch (err) {
            error.value = `Failed to fetch tokens: ${(err as Error).message}`;
            return null;
        } finally {
            isLoading.value = false;
        }
    };

    const sendTransaction = async (tx: Transaction): Promise<string | null> => {
        isLoading.value = true;
        error.value = null;
        try {
            const txHash = await api.sendRawTransaction(tx.toString(true).toUpperCase());
            return txHash;
        } catch (err) {
            error.value = `Failed to send transaction: ${(err as Error).message}`;
            throw err;
        } finally {
            isLoading.value = false;
        }
    };

    return {
        api,
        nexus,
        isLoading,
        error,
        setNexus,
        getAccount,
        getTokens,
        sendTransaction,
    };
}
