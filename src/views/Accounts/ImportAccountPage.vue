<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-buttons(slot="start")
                ion-back-button(defaultHref="/tabs/assets" text="Back")
    ion-content(:fullscreen="true")
        h1.ion-padding(style="padding-left: 32px; font-weight: bolder") Import wallet

        .ion-padding
            ion-textarea(
                label="WIF, hex private key or seed word"
                label-placement="floating"
                fill="solid"
                :rows="4"
                :helperText="helperText"
                @ionInput="setWif"
            )
            .ion-padding
            ion-input(
                label="Password to protect wallet"
                label-placement="floating"
                fill="solid"
                :type="passwordVisible ? 'text' : 'password'"
                v-model="password"
                required
            )
                ion-icon(
                    slot="end"
                    :icon="passwordVisible ? eyeOffOutline : eyeOutline"
                    @click="passwordVisible = !passwordVisible"
                    style="cursor: pointer"
                )
            .ion-padding
            ion-input(
                v-if="isSeedWords"
                label="Number of wallets to create"
                type="number"
                fill="solid"
                label-placement="floating"
                min="1"
                v-model.number="walletQuantity"
                :value="walletQuantity"
                placeholder="Number of wallets"
            )
            .ion-padding

            ion-button(expand="block" @click="askForConfirmation") Import Wallet
</template>

<script setup lang="ts">
import { alertController } from '@ionic/vue';
import { useGlobalStore } from '@/composables/GlobalStore';
import { onBeforeRouteLeave, useRouter } from 'vue-router';

import { computed, ref } from 'vue';

import * as bip39 from 'bip39';
import { hdkey } from '@ethereumjs/wallet';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';
import { askForPassword, showToastError } from '@/utils/ui';
import { getPrivateKeyFromWif } from 'phantasma-sdk-ts';
const passwordVisible = ref(false);

const wif = ref('');
const password = ref('');
const seed = ref<Buffer | null>(null);

const createStep = ref(0);
const newWif = ref('');
const newAddress = ref('');
const newHex = ref('');

const walletQuantity = ref(1);

const isCreating = ref(false);

onBeforeRouteLeave((to, from, next) => {
    wif.value = '';
    password.value = '';
    seed.value = null;
    next();
});

const isSeedWords = computed(() => {
    const words = wif.value.split(' ').length;
    return words == 12 || words == 24;
});

const isWif = computed(() => {
    return wif.value.length == 52;
});

const isHex = computed(() => {
    return wif.value.length == 64;
});

const helperText = computed(() => {
    if (isSeedWords.value) return 'Seed word detected';
    if (isWif.value) return 'WIF private key detected';
    if (isHex.value) return 'Hexadecimal private key detected';
    if (wif.value.length > 0) return 'Invalid WIF, hex private key or seed words';
    return '';
});

function askForConfirmation() {
    askForPassword(pass => {
        if (pass == password.value) importWallet();
        else showToastError('Passwords do not match');
    }, 'Confirm your password');
}

function setWif(event: any) {
    console.log('event', event.target);
    wif.value = event.target!.value;
    console.log('wif', wif.value, wif.value.length);
}

const router = useRouter();

async function importWallet() {
    console.log('Going to import wallet');
    const words = wif.value.split(' ').length;
    if (words == 12 || words == 24) {
        console.log('Using seed words');
        try {
            seed.value = bip39.mnemonicToSeedSync(wif.value);
            const hdWallet = hdkey.EthereumHDKey.fromMasterSeed(seed.value);
            importWalletsFromSeed();
        } catch (err) {
            console.log('Error importing seed words');
            const errorMessage = 'Error importing seed words';
            const alert = await alertController.create({
                header: 'Error',
                message: errorMessage,
                buttons: ['Ok'],
            });
            await alert.present();
            return;
        }
    } else if (wif.value.length == 52) {
        try {
            isCreating.value = true;
            const hex = getPrivateKeyFromWif(wif.value);
            let account = await state.addAccountWithHex(hex, password.value);
        } catch (err) {
            showToastError('Error importing WIF: ' + (err as Error).message);
        }
    } else if (wif.value.length == 64) {
        try {
            isCreating.value = true;
            let account = await state.addAccountWithHex(wif.value, password.value);
        } catch (err) {
            showToastError('Error importing hex private key: ' + (err as Error).message);
        }
    } else if (wif.value.length >= 52) {
        showToastError('Invalid WIF, hex private key or seed words');
    }
    createStep.value = 0;
    wif.value = '';
    password.value = '';
    newWif.value = '';
    newHex.value = '';
    newAddress.value = '';
    // isCreating.value = false;
    router.push('/tabs/assets');
}

async function importWalletsFromSeed() {
    const numWallets = walletQuantity.value;
    const hdWallet = hdkey.EthereumHDKey.fromMasterSeed(seed.value!);
    const root = hdWallet.derivePath(`m/44'/60'/0'/0`);
    for (let i = 0; i < numWallets; i++) {
        const child = root.deriveChild(i);
        const wallet = child.getWallet();
        console.log('new Wallet', wallet, wallet.getAddressString(), wallet.getChecksumAddressString());
        try {
            // isCreating.value = true;
            console.log('adding account with', wallet.getPrivateKeyString().substr(2), password);

            let account = await state.addAccountWithHex(wallet.getPrivateKeyString().substr(2), password.value);
        } catch (err) {
            console.error(err);
            // errorMessage = errorMessage2;
            // errorDialog = true;
        }
    }
    wif.value = '';
    password.value = '';
    seed.value = null;
    // $router.push("/");
}

const state = useGlobalStore();
</script>
<style scoped>
.border-bottom {
    border-bottom: 1px solid #aaaa;
}
</style>
