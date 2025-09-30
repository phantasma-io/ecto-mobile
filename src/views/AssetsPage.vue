<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-buttons(v-if="state.account" slot="start")
                ion-button(@click="openSelectAccount" shape="round")
                    AccountAvatar(:account="state.account")
                    span(style="text-transform: none; font-weight: bolder; font-size: larger") {{ account?.name }}
                    ion-icon(slot="end" :icon="chevronDown")

            ion-buttons(slot="end")
                div(v-if="state.nexus === 'testnet'" style="display: flex; align-items: center; margin-right: 8px")
                    ion-icon(:icon="warning" style="font-size: 24px; color: #ffc107; margin-right: 4px")
                    small TestNet
                ion-button(@click="toggleTheme")
                    ion-icon(slot="icon-only" :icon="themeIcon")
                ion-button(router-link="/settings")
                    ion-icon(slot="icon-only" :icon="settingsOutline")

    // Content when no account avaiable or not selected
    ion-content#main-content(v-if="!state.account" :fullscreen="true")
        // Loading state
        div(
            v-if="!state.hasLoaded || state.isFetching"
            style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 60vh"
        )
            ion-spinner(name="crescent" style="margin-bottom: 16px")
            h2(style="opacity: 0.7; font-size: 1.3rem") Loading accounts...

        // No account found after loading
        div(v-else style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 60vh")
            ion-icon(:icon="informationOutline" style="font-size: 48px; color: var(--ion-color-medium); margin-bottom: 16px")
            h2(style="opacity: 0.7; font-size: 1.3rem; margin-bottom: 8px") Nothing here yet
            p(style="opacity: 0.5; margin-bottom: 24px") You don't have any accounts.
            ion-button(color="primary" shape="round" router-link="/addAccount")
                ion-icon(:icon="add" slot="start")
                | Create Account

    // Main content when account is selected
    ion-content#main-content(v-else :fullscreen="true" :style="{ opacity: state.isFetching ? 0.5 : 1 }")
        ion-header(collapse="condense")
            ion-toolbar
                ion-title(size="large") Assets
        ion-refresher(slot="fixed" @ionRefresh="doRefresh($event)")
            ion-refresher-content
        ion-progress-bar(v-if="showProgressBar" type="indeterminate" color="primary" style="margin-bottom: -4px")
        div(
            v-if="showPullToRefreshHint"
            style="display: flex; justify-content: center; align-items: center; padding: 16px 0 8px 0; opacity: 0.6; font-size: 1.05rem; background-color: var(--ion-color-light-shade)"
        )
            ion-icon(:icon="arrowDownOutline" style="margin-right: 8px; font-size: 1.2em; vertical-align: middle")
            span Pull down to refresh your balances

        div(style="display: flex; justify-content: center; align-items: center; padding-top: 12px")

        div(style="text-align: center")
            ion-label(size="large" style="font-size: 22px") {{ account?.name || 'No Account Selected' }}
            ion-button(
                fill="clear"
                size="small"
                shape="round"
                color="medium"
                @click="copyToClipboard(state.currentAddress)"
                style="margin-top: -10px; margin-left: 4px"
            )
                span(style="text-transform: none !important") {{ formattedCurrentAddress }}
                ion-icon(:icon="copy" style="margin-left: 4px")

        div(style="display: flex; justify-content: center; align-items: center; margin-top: -14px")
            h1(style="font-size: 2.6rem; text-align: center") {{ totalFiatAmount }}
        div(style="display: flex; justify-content: center; align-items: center; opacity: 0.5; margin-top: -32px")
            p(style="font-size: 1.15rem; text-align: center; margin-bottom: 8px") {{ balancesFTs.length + balancesNFTs.length }} Assets

        StakingCard(
            :account="account"
            :stakedSoulFormatted="stakedSoulFormatted"
            :stakedSoulFiatAmount="stakedSoulFiatAmount"
            :accountDescription="accountDescription"
            :kcalUnclaimed="kcalUnclaimed"
            :canClaimKcal="canClaimKcal"
            :canStakeSoul="canStakeSoul"
            :canUnstakeSoul="canUnstakeSoul"
            @claimKcal="claimKcal"
            @stakeMoreOpen="stakeMoreOpen"
            @unstakeOpen="unstakeOpen"
        )

        ion-list(style="border-radius: 16px 16px 0 0; margin-top: 16px")
            ion-list-header
                ion-label Fungible Tokens
            ion-item(:button="true" v-for="balance in balancesFTs" @click="openActions(balance)")
                ion-thumbnail(slot="start" style="width: 36px; height: 36px")
                    img(:src="getAssetIcon(balance.symbol)")
                ion-label
                    h2(style="font-size: 1.4rem") {{ balance.symbol }}
                    p(style="font-size: 0.8rem") {{ getTokenName(balance.symbol) }}
                ion-note(slot="end")
                    p(style="font-size: 1.4rem; margin: 0; text-align: right; color: var(--ion-color-dark)") {{ getAmount(balance) }}
                    p(style="font-size: 0.75rem; margin: 2px; text-align: right") {{ getFiatAmount(balance) }}

            ion-list-header(v-if="balancesNFTs.length > 0")
                ion-label Non-Fungible Tokens
            ion-item(:button="true" v-for="balance in balancesNFTs" :router-link="`nfts/${balance.symbol}`")
                ion-thumbnail(slot="start" style="width: 32px; height: 32px")
                    img(:src="getAssetIcon(balance.symbol)")
                ion-label
                    h2(style="font-size: 1.5rem") {{ balance.symbol }}
                    p(style="font-size: 1rem") {{ getTokenName(balance.symbol) }}
                ion-note(slot="end")
                    p(style="font-size: 1.5rem; margin: 0; text-align: right; color: var(--ion-color-dark)") {{ getAmount(balance) }}

    ion-modal(ref="stakeModal" :is-open="isStakeModalOpen")
        ion-header
            ion-toolbar
                ion-buttons(slot="start")
                    ion-button(@click="isStakeModalOpen = false") Cancel
                ion-title Stake SOUL
        ion-content.ion-padding
            div Max amount to stake &nbsp;{{ stakeMaxBalance }} SOUL
            .ion-padding
                ion-range(
                    :ticks="false"
                    :pin="true"
                    :snaps="true"
                    :min="0"
                    :max="100"
                    :pin-formatter="pinFormatPercentage"
                    @ionChange="onStakeRangeChange($event)"
                )
                    ion-label(slot="start") 0%
                    ion-label(slot="end") 100%
            ion-item
                ion-input(
                    lang="en-US"
                    label="Stake amount"
                    type="number"
                    :value="stakeAmount"
                    :min="0.000001"
                    :max="stakeMaxBalance"
                    @ionInput="e => (stakeAmount = parseFloat(e.target.value + ''))"
                )
                    ion-label(slot="end") SOUL
            ion-button.ion-padding(expand="block" color="primary" @click="() => { stakeSoul(); }")
                ion-icon(:icon="enterOutline" slot="start")
                | Stake {{ stakeAmount }} SOUL

    ion-modal(ref="unstakeModal" :is-open="isUnstakeModalOpen")
        ion-header
            ion-toolbar
                ion-buttons(slot="start")
                    ion-button(@click="isUnstakeModalOpen = false") Cancel
                ion-title Unstake SOUL
        ion-content.ion-padding
            div Max amount to unstake &nbsp;{{ stakedSoulFormatted }} SOUL
            .ion-padding
                ion-range(
                    :ticks="false"
                    :pin="true"
                    :snaps="true"
                    :min="0"
                    :max="100"
                    :pin-formatter="pinFormatPercentage"
                    @ionChange="onUnstakeRangeChange($event)"
                )
                    ion-label(slot="start") 0%
                    ion-label(slot="end") 100%
            ion-item
                ion-input(
                    label="Unstake amount"
                    type="number"
                    :value="unstakeAmount"
                    :min="0.000001"
                    :max="parseFloat(stakedSoulFormatted)"
                    @ionInput="e => (unstakeAmount = parseFloat(e.target.value + ''))"
                )
                    ion-label(slot="end") SOUL
            ion-button.ion-padding(expand="block" color="primary" @click="() => { isUnstakeModalOpen = false; unstakeSoul(); }")
                ion-icon(:icon="exitOutline" slot="start")
                | Unstake {{ unstakeAmount }} SOUL

    ion-modal(ref="transferModal" :is-open="isTransferModalOpen" @ionModalDidDismiss="isTransferModalOpen = false")
        ion-header
            ion-toolbar
                ion-buttons(slot="start")
                    ion-button(@click="isTransferModalOpen = false") Cancel
                //- ion-label Transfer SOUL
        ion-content.ion-padding
            div Max amount to transfer &nbsp;{{ transferMaxBalance }} {{ transferSymbol }}
            .ion-padding
                ion-range(
                    :ticks="false"
                    :pin="true"
                    :snaps="true"
                    :min="0"
                    :max="100"
                    :pin-formatter="pinFormatPercentage"
                    @ionChange="onTransferRangeChange($event)"
                )
                    ion-label(slot="start") 0%
                    ion-label(slot="end") 100%
            ion-item
                ion-input.right-align(
                    label="Send amount"
                    type="number"
                    :value="transferAmount"
                    :min="0.000001"
                    :max="transferMaxBalance"
                    @ionInput="e => (transferAmount = parseFloat(e.target.value + ''))"
                )
                    ion-label(slot="end") {{ transferSymbol }}

            ion-item
                ion-input(
                    v-model="transferAddress"
                    label-placement="floating"
                    label="Destination"
                    type="text"
                    placeholder="Enter address"
                    clear-input
                )
                    ion-button(fill="clear" slot="end" aria-label="Show/hide" @click="isAddressBookModalOpen = true")
                        ion-icon(slot="icon-only" :icon="walletOutline" aria-hidden="true")

            ion-button.ion-padding(expand="block" color="primary" @click="() => { transferFT(); }")
                ion-icon(:icon="shareOutline" slot="start")
                | Transfer

    ion-modal(:is-open="isAddressBookModalOpen" @ionModalDidDismiss="isAddressBookModalOpen = false")
        ion-header
            ion-toolbar
                ion-buttons(slot="start")
                    ion-button(@click="isAddressBookModalOpen = false") Close
                ion-title Address Book
        ion-content.ion-padding
            p Select the address you want to use as destination.
            ion-list
                ion-item(
                    v-for="account in state.allAccounts"
                    :key="account.address"
                    :button="true"
                    @click="() => { isAddressBookModalOpen = false; transferAddress = account.address; }"
                )
                    AccountAvatar(:account="account")
                    ion-label {{ account.name }}
                        p {{ formatAddress(account.address) }}
                    ion-note(slot="end" style="text-align: right")
                        span(style="color: var(--ion-color-dark)") {{ getTotalFiatAmount(account) }}
                        br
                        span {{ account.balances ? account.balances.length : '-' }} assets

    ion-menu(side="start" menu-id="account-menu" content-id="main-content")
        ion-header(:translucent="true")
            ion-toolbar
                ion-title Select Account
        ion-content(:fullscreen="true")
            ion-list
                template(v-for="account in state.allAccounts" :button="true" :key="account.address")
                    ion-item(@click="changeAccount(account)" :class="{ selected: account.address == state.currentAddress }")
                        AccountAvatar(:account="account")
                        ion-label {{ account.name }}
                            p {{ formatAddress(account.address) }}
                        ion-label
                        ion-note(slot="end" style="text-align: right")
                            span(style="color: var(--ion-color-dark)") {{ getTotalFiatAmount(account) }}
                            br
                            span {{ account.balances ? account.balances.length : '-' }} assets

                div(style="border: 1px solid var(--ion-color-light-shade); margin: 8px")

                ion-item(:button="true" router-link="/addAccount")
                    svg-icon(type="mdi" :path="mdiAccountPlusOutline" style="margin-right: 32px")
                    ion-label Add Account
                ion-item(:button="true" router-link="/manageAccounts")
                    //- ion-icon(:icon="add" slot="start")
                    svg-icon(type="mdi" :path="mdiAccountGroupOutline" style="margin-right: 32px")
                    ion-label Manage Accounts
</template>

<script setup lang="ts">
import {
    actionSheetController,
    IonMenu,
    IonTitle,
    IonList,
    IonItem,
    IonModal,
    IonInput,
    IonNote,
    IonListHeader,
    IonContent,
    IonLabel,
    IonThumbnail,
    IonButtons,
    IonButton,
    IonRange,
    IonIcon,
    IonRefresher,
    IonRefresherContent,
    menuController,
    toastController,
    type ActionSheetOptions,
} from '@ionic/vue';
import {
    chevronDown,
    settingsOutline,
    copy,
    shareOutline,
    close,
    sunnyOutline,
    moonOutline,
    cloudUploadOutline,
    warning,
    walletOutline,
    informationOutline,
    arrowDownOutline,
} from 'ionicons/icons';
import { downloadOutline, enterOutline, exitOutline, add } from 'ionicons/icons';

import { type TxArgsData, useGlobalStore, phantasmaAPI, ECM_PAYLOAD } from '@/composables/GlobalStore';
import { computed, onMounted, ref, onUnmounted } from 'vue';
import { type Account, type Balance, ScriptBuilder } from '@/phantasma-sdk-ts';
import { formatBalance, getAssetIcon, getAmount, formatNumber, formatAddress } from '@/utils/utils';
import { mdiAccountGroupOutline, mdiAccountPlusOutline } from '@mdi/js';
import SvgIcon from '@jamescoyle/vue-icon';
import { useRouter } from 'vue-router';
import AccountAvatar from '@/components/AccountAvatar.vue';
import StakingCard from '@/components/StakingCard.vue';
import { getWif, showToastError } from '@/utils/ui';
import { App } from '@capacitor/app';

const state = useGlobalStore();
const { api } = phantasmaAPI;
const gasPrice = 100000;
const minGasLimit = 2100;

const isStakeModalOpen = ref(false);
const stakeMaxBalance = ref(1);
const stakeAmount = ref(0);

const isUnstakeModalOpen = ref(false);
const unstakeMaxBalance = ref(1);
const unstakeAmount = ref(0);

const isTransferModalOpen = ref(false);
const transferMaxBalance = ref(1);
const transferSymbol = ref('');
const transferAmount = ref(1);
const transferAddress = ref('');

const isAddressBookModalOpen = ref(false);

const router = useRouter();

const showProgressBar = computed(() => state.isFetching || state.isSendingTx);

const canStakeSoul = computed(() => {
    return (
        state.account &&
        !state.accountIsReadOnly(state.account.address) &&
        parseFloat(formatBalance(state.account.balances.find((b: Balance) => b.symbol === 'SOUL')?.amount || '0', 8, 5)) > 0
    );
});
const canUnstakeSoul = computed(() => {
    return (
        state.account && !state.accountIsReadOnly(state.account.address) && parseFloat(formatBalance(state.account.stake || '0', 8, 5)) > 0
    );
});
const canClaimKcal = computed(() => {
    return (
        state.account &&
        !state.accountIsReadOnly(state.account.address) &&
        parseFloat(formatBalance(state.account.unclaimed || '0', 10, 5)) > 0
    );
});

const pinFormatPercentage = (val: number) => `${val}%`;

const openActions = async (balance: Balance) => {
    const actions: ActionSheetOptions = {
        header: `Actions for ${balance.symbol}`,
        buttons: [
            {
                text: 'Transfer',
                icon: shareOutline,
                handler: () => {
                    console.log('Transfer clicked ', balance);
                    isTransferModalOpen.value = true;
                    transferSymbol.value = balance.symbol;
                    transferMaxBalance.value = parseFloat(formatBalance(balance.amount, balance.decimals, 5));
                },
                disabled: state.accountIsReadOnly(state.account?.address),
            },
            {
                text: 'Cancel',
                icon: close,
                role: 'cancel',
                handler: () => {
                    console.log('Cancel clicked');
                },
            },
        ],
    };

    if (balance.symbol === 'SOUL') {
        actions.buttons.unshift({
            text: 'Unstake',
            icon: exitOutline,
            handler: () => {
                console.log('Unstake clicked');
                unstakeOpen();
            },
            disabled: !canUnstakeSoul.value,
        });
        actions.buttons.unshift({
            text: parseInt(account.value?.stake || '0') > 0 ? 'Stake more' : 'Stake',
            icon: enterOutline,
            handler: () => {
                console.log('Stake clicked');
                stakeMoreOpen();
            },
            disabled: !canStakeSoul.value,
        });
    } else if (balance.symbol === 'KCAL') {
        actions.buttons.unshift({
            text: 'Claim',
            icon: downloadOutline,
            handler: () => {
                console.log('Claim clicked');
                claimKcal();
            },
            disabled: !canClaimKcal.value,
        });
    }

    const actionSheet = await actionSheetController.create(actions);
    await actionSheet.present();
};

function getTotalFiatAmount(account: Account) {
    if (!account || !account.balances) return '-';
    let total =
        account?.balances.reduce((acc: number, balance: Balance) => {
            const val = parseFloat(formatBalance(balance.amount, balance.decimals, 5).replace(/,/gi, ''));
            const rate = state.getRate(balance.symbol);
            if (rate >= 0) {
                return acc + val * rate;
            }
            return acc;
        }, 0) || 0;

    // add staked
    const stake = account?.stake || '0';
    const stakeVal = parseFloat(formatBalance(stake, 8, 5).replace(/,/gi, ''));
    const stakeRate = state.getRate('SOUL');
    total += stakeRate >= 0 ? stakeVal * stakeRate : 0;
    return state.currencySymbol + formatNumber(total.toFixed(1));
}

const changeAccount = async (account: Account) => {
    state.setCurrentAddress(account.address);
    state.fetchAll();
    await menuController.close('account-menu');
};

const accountDescription = computed(() => {
    if (!state.account) return '';
    const balances = state.account.balances.filter((balance: Balance) => balance.amount !== '0');
    let desc = '';
    if (parseInt(state.account?.stake || '0') / Math.pow(10, 8) > 50000) {
        desc = 'Soulmaster';
        const crowns = state.account.balances.find((balance: Balance) => balance.symbol === 'CROWN')?.ids?.length || 0;
        if (crowns && crowns > 0) {
            desc += ` with ${crowns} CROWN${crowns > 1 ? 's' : ''}`;
        }
    }
    return desc;
});

const onTransferRangeChange = (event: any) => {
    const value = event.detail.value;
    transferAmount.value = (value / 100) * transferMaxBalance.value;
};

const onStakeRangeChange = (event: any) => {
    const value = event.detail.value;
    stakeAmount.value = (value / 100) * stakeMaxBalance.value;
};

const onUnstakeRangeChange = (event: any) => {
    const value = event.detail.value;
    unstakeAmount.value = (value / 100) * unstakeMaxBalance.value;
};

const account = computed(() => state.account);
const balancesNFTs = computed(() => state.account?.balances.filter((balance: Balance) => balance.ids && balance.ids.length > 0) || []);
const balancesFTs = computed(() => state.account?.balances.filter((balance: Balance) => !balance.ids) || []);

const totalFiatAmount = computed(() => getTotalFiatAmount(state.account!));

const formattedCurrentAddress = computed(() => {
    const address = state.currentAddress || 'No address set';
    return address.slice(0, 6) + '...' + address.slice(-8);
});

const stakedSoulFormatted = computed(() => {
    const stake = state.account?.stake || '0';
    return formatBalance(stake, 8);
});

const stakedSoulFiatAmount = computed(() => {
    const stake = state.account?.stake || '0';
    const val = parseFloat(formatBalance(stake, 8, 5).replace(/,/gi, ''));
    const rate = state.getRate('SOUL');
    if (rate >= 0) {
        return state.currencySymbol + formatNumber((val * rate).toFixed(1));
    }
    return '';
});

const kcalUnclaimed = computed(() =>
    !state.account || !state.account.unclaimed ? '0 KCAL' : formatBalance(state.account!.unclaimed, 10) + ' KCAL'
);

const getTokenName = (symbol: string) => {
    const token = state.tokens.find(token => token.symbol === symbol);
    return token ? token.name : symbol;
};

const getFiatAmount = (balance: Balance) => {
    const val = parseFloat(formatBalance(balance.amount, balance.decimals, 5).replace(/,/gi, ''));
    const rate = state.getRate(balance.symbol);
    if (rate >= 0) {
        return state.currencySymbol + formatNumber((val * rate).toFixed(1));
    }
    return '';
};

const isDarkTheme = computed(() => state.settings.theme == 'dark');
const themeIcon = computed(() => (isDarkTheme.value ? moonOutline : sunnyOutline));

const toggleTheme = () => {
    state.setTheme(isDarkTheme.value ? 'light' : 'dark');
};

let backButtonListenerHandle;

onMounted(async () => {
    App.addListener('appStateChange', appState => {
        console.log('App appState changed: ', appState.isActive);
        if (appState.isActive) {
            // app has come to the foreground
            setTimeout(() => {
                state.fetchAll();
            }, 500);
        }
    }).then(handle => {
        backButtonListenerHandle = handle;
    });

    App.addListener('backButton', e => {
        console.log('Back button pressed', router.currentRoute.value.fullPath);
        if (router.currentRoute.value.fullPath === '/tabs/assets') {
            if (isAddressBookModalOpen.value) {
                isAddressBookModalOpen.value = false;
                return;
            } else if (isTransferModalOpen.value) {
                isTransferModalOpen.value = false;
                return;
            } else if (isStakeModalOpen.value) {
                isStakeModalOpen.value = false;
                return;
            } else if (isUnstakeModalOpen.value) {
                isUnstakeModalOpen.value = false;
                return;
            }
            App.exitApp();
        } else {
            router.back();
        }
    });
});

onUnmounted(() => {
    if (backButtonListenerHandle) {
        backButtonListenerHandle.remove();
    }
});

async function checkTx(tx: string) {
    console.log('Checking transaction:', tx);

    let successful = false;
    let retries = 0;
    let errMsg: string | null = null;

    while (!successful && !errMsg && retries < 5) {
        // wait 2 secs
        await new Promise(resolve => setTimeout(resolve, 2000));
        const txdata = await api.getTransaction(tx);
        console.log('checkTx', txdata);
        ++retries;
        if ((txdata as any).error) console.log('Error in getTransaction (may be pending)', (txdata as any).error);
        if (!txdata) return null;
        if (txdata.state == 'Fault') {
            if (txdata.events) {
                const errEv = txdata.events.find(e => e.kind == 'ExecutionFailure');
                if (errEv) {
                    errMsg = `Execution failure in ${errEv.contract} contract`;
                    const data = errEv.data;
                    if (data) {
                        try {
                            const hex = data.substring(2);
                            let str = '';
                            for (let i = 0; i < hex.length; i += 2) str += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
                            errMsg = str;
                        } catch {}
                    }
                    if (errEv?.contract == 'stake') {
                        errMsg += '. (Note: there is a 24h cooldown period after staking or claiming KCAL)';
                    }
                }
            }
            if (!errMsg) errMsg = 'Unknown error';
        }
        if (txdata.state == 'Halt') {
            successful = true;
            console.log('Transaction successful:', tx, 'at retry', retries, 'with fee', txdata.fee);
        }
    }

    if (errMsg) {
        console.log('Transaction failed:', errMsg);
        const toastError = await toastController.create({
            message: errMsg,
            duration: 3000,
            position: 'bottom',
            positionAnchor: 'bottom-tab-bar',
            cssClass: 'toast',
            icon: cloudUploadOutline,
        });
        await toastError.present();
    }

    if (successful) {
        const toastOk = await toastController.create({
            message: 'Transaction submitted successfully!',
            duration: 3000,
            position: 'bottom',
            positionAnchor: 'bottom-tab-bar',
            cssClass: 'toast',
        });
        await toastOk.present();
    }
}

async function claimKcal() {
    if (!account.value) return;

    console.log('Claiming kcal...');
    const address = account.value.address;

    const toast = await toastController.create({
        message: 'Claiming KCAL...',
        duration: 3000,
        position: 'bottom',
        positionAnchor: 'bottom-tab-bar',
        cssClass: 'toast',
    });
    await toast.present();

    let sb = new ScriptBuilder();

    console.log('account', account.value);
    const kcalBalance = account.value.balances.find(b => b.symbol == 'KCAL');

    if (kcalBalance != null && kcalBalance.amount != '0') {
        sb.AllowGas(address, sb.NullAddress, gasPrice, minGasLimit);
        sb.CallContract('stake', 'Claim', [address, address]);
    } else {
        console.log('no kcal');
        sb.CallContract('stake', 'Claim', [address, address]);
        sb.AllowGas(address, sb.NullAddress, gasPrice, minGasLimit);
    }

    sb.SpendGas(address);
    const script = sb.EndScript();

    const txdata: TxArgsData = {
        nexus: state.nexus,
        chain: 'main',
        script,
        payload: ECM_PAYLOAD,
    };

    const wif = await getWif();
    if (!wif) return;

    try {
        state.isSendingTx = true;
        const tx = await state.signTx(txdata, wif);
        console.log('tx successful: ' + tx);
        await checkTx(tx);
    } catch (err) {
        console.log('tx error: ' + err);
        showToastError('Transaction failed!');
    } finally {
        state.isSendingTx = false;
    }
}

const stakeMoreOpen = async () => {
    console.log('Opening stake modal...');
    isStakeModalOpen.value = true;
    stakeMaxBalance.value = parseFloat(formatBalance(state.account?.balances.find(b => b.symbol === 'SOUL')?.amount || '0', 8, 5));
    stakeAmount.value = 0;
};

const unstakeOpen = async () => {
    console.log('Opening unstake modal...');
    isUnstakeModalOpen.value = true;
    unstakeMaxBalance.value = parseFloat(stakedSoulFormatted.value);
    unstakeAmount.value = 0;
};

const copyToClipboard = async (text: string) => {
    try {
        await navigator.clipboard.writeText(text);
        console.log('Text copied to clipboard:', text);
    } catch (err) {
        console.error('Failed to copy text: ', err);
    }
};

const showPullToRefreshHint = computed(() => {
    return !state.settings.hints?.assetsPullToRefresh;
});

const doRefresh = async (ev: CustomEvent | any) => {
    if (!state.settings.hints.assetsPullToRefresh) {
        state.settings.hints.assetsPullToRefresh = true;
        state.saveSettings();
        console.log('Pull to refresh hint shown', state.settings.hints);
    }
    console.log('Refreshing data for', api.nexus, api.host);

    await state.fetchAccount();
    // Fetch the tokens again
    // await state.fetchTokens()

    // Complete the refresher after the data is fetched
    ev.target.complete();
};

const openSelectAccount = async () => {
    await menuController.toggle('account-menu');
    console.log('Menu opened');
};

const stakeSoul = async () => {
    if (!account.value) return;
    const address = account.value.address;

    const sb = new ScriptBuilder();

    sb.AllowGas(address, sb.NullAddress, gasPrice, minGasLimit);
    sb.CallContract('stake', 'Stake', [address, Math.floor(stakeAmount.value * 10 ** 8)]);
    sb.SpendGas(address);
    const script = sb.EndScript();

    const txdata: TxArgsData = {
        nexus: state.nexus,
        chain: 'main',
        script,
        payload: ECM_PAYLOAD,
    };

    const wif = await getWif();
    if (!wif) return;

    try {
        state.isSendingTx = true;
        const tx = await state.signTx(txdata, wif);
        isStakeModalOpen.value = false;
        console.log('tx successful: ' + tx);
        await checkTx(tx);
    } catch (err) {
        console.log('tx error: ' + err);
        showToastError('Stake transaction failed!' + err);
    } finally {
        state.isSendingTx = false;
    }

    isStakeModalOpen.value = false;

    // Optionally refresh balances after a delay
    setTimeout(async () => {
        await state.fetchAccount();
    }, 2500);
};

const unstakeSoul = async () => {
    if (!account.value) return;

    const address = account.value.address;
    const sb = new ScriptBuilder();

    sb.AllowGas(address, sb.NullAddress, gasPrice, minGasLimit);
    sb.CallContract('stake', 'Unstake', [address, Math.floor(unstakeAmount.value * 10 ** 8)]);
    sb.SpendGas(address);
    const script = sb.EndScript();

    const txdata: TxArgsData = {
        nexus: state.nexus,
        chain: 'main',
        script,
        payload: ECM_PAYLOAD,
    };

    const wif = await getWif();
    if (!wif) return;

    try {
        state.isSendingTx = true;
        let tx = '';
        tx = await state.signTx(txdata, wif);
        console.log('tx successful: ' + tx);
        await checkTx(tx);
    } catch (err) {
        console.log('tx error: ' + err);
        showToastError('Unstake transaction failed!');
    } finally {
        state.isSendingTx = false;
    }

    isUnstakeModalOpen.value = false;
    setTimeout(async () => {
        await state.fetchAccount();
    }, 2500);
};

const transferFT = async () => {
    if (!account.value) return;
    console.log('Transfering FT', transferAmount.value, transferSymbol.value, transferAddress.value);
    if (!transferSymbol.value || !transferAmount.value || !transferAddress.value) {
        showToastError('Please fill all transfer fields.');
        return;
    }

    const balance = account.value.balances.find(b => b.symbol === transferSymbol.value);
    if (!balance) {
        showToastError('Token not found in your balances.');
        return;
    }

    const decimals = balance.decimals || 8;
    const amountRaw = Math.floor(transferAmount.value * Math.pow(10, decimals));
    if (amountRaw <= 0) {
        showToastError('Amount must be greater than zero.');
        return;
    }

    const address = account.value.address;

    const sb = new ScriptBuilder();
    sb.AllowGas(address, sb.NullAddress, gasPrice, minGasLimit);
    sb.CallInterop('Runtime.TransferTokens', [address, transferAddress.value, transferSymbol.value, amountRaw, []]);
    sb.SpendGas(address);
    const script = sb.EndScript();

    const txdata: TxArgsData = {
        nexus: state.nexus,
        chain: 'main',
        script,
        payload: ECM_PAYLOAD,
    };

    const wif = await getWif();
    if (!wif) return;

    try {
        state.isSendingTx = true;
        const tx = await state.signTx(txdata, wif);
        isTransferModalOpen.value = false;
        await checkTx(tx);
    } catch (err) {
        console.log('tx error: ' + err);
        showToastError('Transfer transaction failed!');
    } finally {
        state.isSendingTx = false;
    }

    isTransferModalOpen.value = false;
    setTimeout(async () => {
        await state.fetchAccount();
    }, 2500);
};
</script>
<style scoped>
ion-list {
    --ion-item-background: var(--ion-color-light);
    --ion-item-border-color: var(--ion-color-light);
}

ion-list-header {
    padding-top: 0px;
    min-height: 32px !important;
    opacity: 0.25;
    --ion-item-background: var(--ion-color-light);
    --ion-item-border-color: var(--ion-color-light);
}

ion-button {
    margin: 0 auto;
}

ion-item.selected::part(native) {
    background: var(--ion-color-light-shade);
}
</style>
