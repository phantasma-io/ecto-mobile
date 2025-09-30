<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-buttons(slot="start")
                ion-back-button(defaultHref="/tabs/assets" text="Back")
    ion-content(:fullscreen="true")
        h1.ion-padding(style="padding-left: 32px; padding-bottom: 0; font-weight: bolder") Wallet creation

        .ion-padding(v-if="createStep == 0")
            p(style="padding: 0 16px 16px 16px") Write down the following seed words in a secure place. They allow to reimport your wallet if you lose access to this device.
            ion-grid(style="padding: 8px 0")
                ion-row(v-for="row in 4" :key="row" style="margin-bottom: 4px")
                    ion-col(v-for="col in 3" :key="col" style="padding: 4px")
                        div(
                            style="background: var(--ion-color-light-tint); border-radius: 12px; padding: 12px 0; margin: 0; text-align: left; font-weight: 500; font-size: 18px; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1)"
                        )
                            small(style="font-size: 14px; margin-left: 8px; margin-right: 4px; opacity: 0.5") {{ (row - 1) * 3 + (col - 1) + 1 }}.
                            span &nbsp;{{ seedWords[(row - 1) * 3 + (col - 1)] }}

            div(style="display: flex; justify-content: center; align-items: center")
                ion-button(
                    fill="clear"
                    color="medium"
                    :text-capitalize="false"
                    @click="copySeedWords"
                    style="margin: 12px auto; text-transform: none"
                )
                    ion-icon(:icon="copy" slot="start")
                    | copy to clipboard

            ion-button(expand="block" @click="createStep = 1" style="margin: 8px") Continue

        div(v-if="createStep == 1")
            p(style="padding: 16px 32px") Select the words in the correct order to verify you have saved them.
            ion-grid(style="padding: 16px")
                ion-row(v-for="row in 4" :key="row" style="margin-bottom: 4px")
                    ion-col(v-for="col in 3" :key="col" style="padding: 4px")
                        div(
                            :class="{ 'highlighted-cell': curWordToPutIn === (row - 1) * 3 + (col - 1), 'half-opacity': !isMissingWord((row - 1) * 3 + (col - 1)) }"
                            style="background: var(--ion-color-light-tint); border-radius: 12px; padding: 12px 0; margin: 0; text-align: left; font-weight: 500; font-size: 18px; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1)"
                        )
                            small(style="font-size: 14px; margin-left: 8px; margin-right: 4px; opacity: 0.5") {{ (row - 1) * 3 + (col - 1) + 1 }}.
                            span(v-if="!isMissingWord((row - 1) * 3 + (col - 1))") &nbsp;{{ seedWords[(row - 1) * 3 + (col - 1)] }}

            div(style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin: 16px 0")
                button(
                    v-for="word in possibleWords"
                    :key="word"
                    @click="pickPossibleWord(word)"
                    style="padding: 8px 18px; border-radius: 8px; color: white; border: 1px solid #ccc; background: var(--ion-color-primary); font-size: 18px; font-weight: 500; cursor: pointer; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07); transition: background 0.2s"
                ) {{ word }}

            ion-button.ion-padding(v-if="!curWordToPutIn" expand="block" @click="createStep = 2") Continue

        div(v-if="createStep == 2")
            .ion-padding
                ion-item.ion-padding
                    ion-label(style="min-width: 220px") Number of wallets to create
                    ion-input(
                        type="number"
                        label-placement="floating"
                        min="1"
                        v-model.number="walletQuantity"
                        :value="walletQuantity"
                        placeholder="Number of wallets"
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
                ion-button(expand="block" @click="askForConfirmation" :disabled="!password || isCreating")
                    template(v-if="isCreating")
                        ion-spinner(name="crescent" slot="start" style="margin-right: 8px")
                    | Create wallets
</template>

<script setup lang="ts">
import { useGlobalStore } from '@/composables/GlobalStore';
import { useRouter } from 'vue-router';
import { eyeOutline, eyeOffOutline, copy } from 'ionicons/icons';

import { onBeforeMount, computed, ref, watch } from 'vue';

import WIF from 'wif';
import * as bip39 from 'bip39';
import { hdkey } from '@ethereumjs/wallet';
import { askForPassword, showToastError } from '@/utils/ui';

const wordCheckOptions = [
    [0, 4, 6, 10],
    [1, 6, 7, 11],
    [2, 7, 9, 11],
    [3, 5, 8, 11],
    [1, 3, 7, 11],
];

const words = ['clear', 'pear', 'isolate', 'journey', 'spear', 'turn', 'take', 'photo', 'look', 'year', 'wake', 'normal'];

const wif = ref('');
const password = ref('');
const seed = ref<Buffer | null>(null);
const seedWords = ref<string[]>([]);

const createStep = ref(0);
const newWif = ref('');

const walletQuantity = ref(1);
const passwordVisible = ref(false);

const isCreating = ref(false);

const wordsToPutIn = ref([2, 4, 6, 10]);

// possibleWords holds the missing words in random order
const possibleWords = ref<string[]>([]);

function shuffle(array: string[]) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function isMissingWord(idx: number) {
    return wordsToPutIn.value.indexOf(idx) >= 0;
}

const curWordToPutIn = computed(() => {
    if (wordsToPutIn.value.length == 0) return null;
    return wordsToPutIn.value[0];
});

// on step 1, initialize possibleWords
function setupPossibleWords() {
    wordsToPutIn.value = wordCheckOptions[Math.floor(Math.random() * wordCheckOptions.length)];
    possibleWords.value = shuffle(wordsToPutIn.value.map(idx => seedWords.value[idx]));
}

function pickPossibleWord(word: string) {
    if (curWordToPutIn.value === null) return;
    const correctWord = seedWords.value[curWordToPutIn.value];
    if (word === correctWord) {
        // Correct word picked
        wordsToPutIn.value.shift(); // remove the first element
        possibleWords.value = possibleWords.value.filter(w => w !== word);
        if (wordsToPutIn.value.length == 0) {
            // All words placed
            showToastError('All words placed correctly!');
        }
    } else {
        // Incorrect word picked
        showToastError('Incorrect word, try again.');
    }
}

onBeforeMount(() => {
    console.log('Mounted');
    generate();
    setupPossibleWords();
});

// Watch for createStep change to 1 to setup possibleWords
watch(createStep, val => {
    if (val === 1) {
        setupPossibleWords();
    }
});

function copySeedWords() {
    const textToCopy = seedWords.value.join(' ');
    navigator.clipboard.writeText(textToCopy).then(
        () => {
            console.log('Text copied to clipboard');
        },
        err => {
            console.error('Could not copy text: ', err);
        }
    );
}

function askForConfirmation() {
    askForPassword(pass => {
        if (pass == password.value) importWalletsFromSeed();
        else showToastError('Passwords do not match');
    }, 'Confirm your password');
}

function generate() {
    let buf = new Uint8Array(32);
    let pk = new Buffer(32);
    window.crypto.getRandomValues(buf);
    for (let i = 0; i < 32; ++i) {
        pk.writeUInt8(buf[i], i);
    }
    const wif = WIF.encode(128, pk, true);
    newWif.value = wif;

    const mnemonic = bip39.generateMnemonic();
    seedWords.value = mnemonic.split(' ');
    seed.value = bip39.mnemonicToSeedSync(mnemonic);

    createStep.value = 0;
}

async function importWalletsFromSeed() {
    isCreating.value = true;
    const numWallets = walletQuantity.value;
    const hdWallet = hdkey.EthereumHDKey.fromMasterSeed(seed.value!);
    const root = hdWallet.derivePath(`m/44'/60'/0'/0`);
    for (let i = 0; i < numWallets; i++) {
        const child = root.deriveChild(i);
        const wallet = child.getWallet();
        console.log('new Wallet', wallet, wallet.getAddressString(), wallet.getChecksumAddressString());
        try {
            // isLoading = true;
            const account = await state.addAccountWithHex(wallet.getPrivateKeyString().substr(2), password.value);
        } catch (err) {
            console.error(err);
            // errorMessage = errorMessage2;
            // errorDialog = true;
        }
    }
    wif.value = '';
    password.value = '';
    seed.value = null;
    isCreating.value = false;
    createStep.value = 0;
    generate(); // regenerate for next time
    // $router.push("/");

    console.log('navigating back to /tab/assets');
    router.push('/tabs/assets');
}

const state = useGlobalStore();
const router = useRouter();
</script>
<style scoped>
.border-bottom {
    border-bottom: 1px solid #aaaa;
}
.highlighted-cell {
    box-shadow: 0 2px 8px rgba(255, 224, 102, 0.3);
    border: 2px solid var(--ion-color-primary) !important;
}
.half-opacity {
    opacity: 0.4;
}
</style>
