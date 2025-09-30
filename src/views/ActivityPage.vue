<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-title Activity
    ion-content(:fullscreen="true")
        ion-header(collapse="condense")
            ion-toolbar
                ion-title(size="large") Activity
        ion-refresher(slot="fixed" @ionRefresh="doRefresh($event)")
            ion-refresher-content

        ion-progress-bar(v-if="showProgressBar" type="indeterminate" color="primary")
        .push-to-refresh(v-if="showPullToRefreshHint")
            ion-icon(:icon="arrowDownOutline" style="margin-right: 8px; font-size: 1.2em; vertical-align: middle")
            span Pull down to refresh your balances

        ion-list(:inset="false")
            div(v-for="period in transactionsByPeriod" :key="period.period")
                ion-item-divider(mode="ios")
                    ion-label
                        small {{ period.period }}
                    ion-note(slot="end")
                        small {{ period.transactions.length }} txs
                ion-item(
                    v-for="tx in period.transactions"
                    key:="tx.hash"
                    button
                    :detail="true"
                    :detailIcon="eyeOutline"
                    @click="viewTransaction(tx)"
                )
                    ion-thumbnail
                        small {{ getTime(tx.timestamp) }}
                        br
                        small
                            strong {{ getDate(tx.timestamp) }}
                    ion-label
                        div(v-for="desc in getDescriptions(tx)" style="padding-top: 8px; padding-bottom: 8px")
                            div(style="padding-left: 34px")
                                div(style="position: absolute")
                                    svg-icon(
                                        type="mdi"
                                        :path="getMdiIcons(desc.icon)"
                                        :style="{ color: desc.iconColor, transform: 'translate(-34px, 0px)' }"
                                    )
                                ion-label {{ desc.text }}
                                ion-note {{ desc.tooltip }}
                    ion-note(slot="end") {{ tx.events.length }} events
</template>

<script setup lang="ts">
import { computed } from 'vue';
import {
    IonPage,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonThumbnail,
    IonIcon,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
} from '@ionic/vue';
import { isFungible, isNFT, useGlobalStore } from '@/composables/GlobalStore';
import { arrowDownOutline, eyeOutline } from 'ionicons/icons';
import { getInfusionEventData, getMarketEventData, getString, getTokenEventData } from '../phan-js/vm/EventData';
import { formatAddress, formatSymbol } from '@/utils/utils';
import SvgIcon from '@jamescoyle/vue-icon';
import { mdiIcons } from '@/utils/icons';

const state = useGlobalStore();

const showPullToRefreshHint = computed(() => {
    return !state.settings.hints?.activityPullToRefresh;
});

const showProgressBar = computed(() => {
    return state.isFetchingTransactions;
});

function getMdiIcons(icon: any) {
    return (mdiIcons as any)[icon];
}

function getTime(timestamp: number) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString();
}

function getDate(timestamp: number) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString();
}

const transactionsByPeriod = computed(() => {
    const periods = [
        { period: 'Today', transactions: getTodayTransactions() },
        { period: 'A week ago', transactions: getLastWeekTransactions() },
        { period: 'A month ago', transactions: getLastMonthTransactions() },
        { period: 'A year ago', transactions: getLastYearTransactions() },
        {
            period: 'Past years',
            transactions: state.transactions.filter((tx: any) => {
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const lastWeek = new Date();
                lastWeek.setDate(today.getDate() - 7);

                const lastMonth = new Date();
                lastMonth.setDate(today.getDate() - 30);

                const lastYear = new Date();
                lastYear.setFullYear(today.getFullYear() - 1);

                const txDate = new Date(tx.timestamp * 1000);
                return txDate < lastYear;
            }),
        },
    ];

    return periods.filter(period => period.transactions.length > 0);
});

function getTodayTransactions() {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of the day
    return state.transactions.filter((tx: any) => {
        const txDate = new Date(tx.timestamp * 1000);
        return txDate >= today;
    });
}

function getLastWeekTransactions() {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of the day

    const lastWeek = new Date();
    lastWeek.setDate(today.getDate() - 7); // Set to 7 days ago

    return state.transactions.filter((tx: any) => {
        const txDate = new Date(tx.timestamp * 1000);
        return txDate >= lastWeek && txDate < today;
    });
}

function getLastMonthTransactions() {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of the day

    const lastWeek = new Date();
    lastWeek.setDate(today.getDate() - 7); // Set to 7 days ago

    const lastMonth = new Date();
    lastMonth.setDate(today.getDate() - 30); // Set to 30 days ago

    return state.transactions.filter((tx: any) => {
        const txDate = new Date(tx.timestamp * 1000);
        return txDate >= lastMonth && txDate < lastWeek;
    });
}

function getLastYearTransactions() {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of the day

    const lastMonth = new Date();
    lastMonth.setDate(today.getDate() - 30); // Set to 30 days ago

    const lastYear = new Date();
    lastYear.setFullYear(today.getFullYear() - 1); // Set to 1 year ago

    return state.transactions.filter((tx: any) => {
        const txDate = new Date(tx.timestamp * 1000);
        return txDate >= lastYear && txDate < lastMonth;
    });
}

function viewTransaction(tx: any) {
    if (typeof window !== 'undefined' && tx && tx.hash) {
        const url = `https://explorer.phantasma.info/en/transaction?id=${tx.hash}&tab=overview`;
        window.open(url, '_blank');
    }
}

function getDescriptions(tx: any): any[] {
    console.log('tx', tx.hash);
    const address = state.currentAddress;
    let res: any[] = [];

    const txSetName = 'setName';
    const txMinted = 'minted';
    const txBurned = 'burned';
    const txClaimed = 'claimed';
    const txStaked = 'staked';
    const txSwapped = 'swapped';
    const txSentTo = 'sentTo';
    const txPaid = 'paid';
    const txSent = 'sent';
    const txFrom = 'from';
    const txFor = 'for';
    const txReceived = 'received';
    const txListed = 'listed';
    const txnftSale = 'nftSale';
    const txInfused = 'infused';
    const txWith = 'with';
    const txUnshown = 'unshown';
    const txBid = 'bid';
    const txAuction = 'auction';
    const txSale = 'sale';

    if (tx == null || tx.events == null) {
        console.log('TX undefined or no events');
        return [];
    }

    const events = tx.events;
    let numInfusionCrownEvents = 0;
    for (let i = 0; i < events.length; ++i) {
        const ev = events[i];
        switch (ev.kind) {
            case 'AddressRegister': {
                res.push({
                    icon: 'mdi-account',
                    text: txSetName + ': ' + getString(ev.data),
                });
                break;
            }
            case 'TokenMint': {
                const data = getTokenEventData(ev.data);
                if (ev.address != address) break;
                if (isFungible(data.symbol)) {
                    const amount = data.value;
                    res.push({
                        icon: 'mdi-plus-circle-outline',
                        iconColor: 'deepskyblue',
                        text: txMinted + ' ' + formatSymbol(amount, data.symbol),
                    });
                } else {
                    const nftId = data.value;
                    if (ev.address == address) {
                        res.push({
                            icon: 'mdi-plus-circle-outline',
                            iconColor: 'deepskyblue',
                            text: txMinted + ' NFT (' /*+ nftId + " of "*/ + data.symbol + ')',
                            postIcon: 'mdi-eye-outline',
                            postIconColor: 'gray',
                            nftId,
                            symbol: data.symbol,
                        });
                    }
                }
                break;
            }
            case 'TokenBurn': {
                const data = getTokenEventData(ev.data);
                if (ev.address != address) break;
                if (isFungible(data.symbol)) {
                    const amount = data.value;
                    res.push({
                        icon: 'mdi-fire',
                        iconColor: 'crimson',
                        text: txBurned + ' ' + formatSymbol(amount, data.symbol),
                    });
                } else {
                    res.push({
                        icon: 'mdi-fire',
                        iconColor: 'crimson',
                        text: txBurned + ' NFT (' + data.symbol + ')',
                    });
                }
                break;
            }
            case 'TokenClaim': {
                const data = getTokenEventData(ev.data);
                if (ev.address != address) break;
                if (isFungible(data.symbol) && data.symbol != 'KCAL') {
                    const amount = data.value;
                    res.push({
                        icon: 'mdi-star-outline',
                        iconColor: 'deepskyblue',
                        text: txClaimed + ' ' + formatSymbol(amount, data.symbol),
                    });
                } else if (!isFungible(data.symbol)) {
                    const nftId = data.value;
                    res.push({
                        icon: 'mdi-star-outline',
                        iconColor: 'deepskyblue',
                        text: txClaimed + ' NFT (' + data.symbol + ')',
                        postIcon: 'mdi-eye-outline',
                        postIconColor: 'gray',
                        nftId,
                        symbol: data.symbol,
                    });
                }
                break;
            }
            case 'TokenStake': {
                const data = getTokenEventData(ev.data);
                if (ev.address != address) break;
                if (ev.contract == 'stake') {
                    const amount = data.value;
                    res.push({
                        icon: 'mdi-bank-transfer-in',
                        iconColor: 'deepskyblue',
                        text: txStaked + ' ' + formatSymbol(amount, data.symbol),
                    });
                }
                if (ev.contract == 'swap') {
                    const amount = data.value;
                    res.push({
                        icon: 'mdi-swap-horizontal',
                        iconColor: 'deepskyblue',
                        text: txSwapped + ' ' + formatSymbol(amount, data.symbol),
                    });
                }
                if (ev.contract == 'sale') {
                    const amount = data.value;
                    res.push({
                        icon: 'mdi-swap-horizontal',
                        iconColor: 'deepskyblue',
                        text: txSale + ' ' + formatSymbol(amount, data.symbol),
                    });
                }
                break;
            }
            case 'TokenSend': {
                const data = getTokenEventData(ev.data);
                if (ev.address == address) {
                    if (isFungible(data.symbol)) {
                        const amount = data.value;
                        let to: string | null = null;
                        let isPayment = false;

                        if (i + 1 < events.length && ev.data == events[i + 1].data) {
                            to = txSentTo + ' ' + formatAddress(events[i + 1].address);
                            isPayment = events[i + 1].address == 'S3dBVkyE9kdfbBjh7HMEr1BfPTg53CeSWaj3srYzBTZ4vyK';
                        }

                        if (isPayment)
                            res.push({
                                icon: 'mdi-cash',
                                iconColor: 'crimson',
                                text: txPaid + ' ' + formatSymbol(amount, data.symbol),
                            });
                        else
                            res.push({
                                icon: 'mdi-arrow-right-bold-outline',
                                iconColor: 'crimson',
                                text: txSent + ' ' + formatSymbol(amount, data.symbol),
                                tooltip: to,
                            });
                    } else {
                        const nftId = data.value;
                        let to: string | null = null;
                        if (i + 1 < events.length && ev.data == events[i + 1].data) {
                            to = txSentTo + ' ' + formatAddress(events[i + 1].address);
                        }
                        res.push({
                            icon: 'mdi-arrow-right-bold-outline',
                            iconColor: 'crimson',
                            postIcon: 'mdi-eye-outline',
                            postIconColor: 'gray',
                            text: txSent + ' NFT (' + data.symbol + ') ',
                            nftId,
                            symbol: data.symbol,
                            tooltip: to,
                        });
                    }
                }
                break;
            }
            case 'TokenReceive': {
                const data = getTokenEventData(ev.data);

                let from: string | null = null;
                if (i > 0 && ev.data == events[i - 1].data) {
                    from = txFrom + ' ' + formatAddress(events[i - 1].address);
                }

                if (ev.address == address) {
                    if (isFungible(data.symbol)) {
                        const amount = data.value;
                        res.push({
                            icon: 'mdi-arrow-left-bold-outline',
                            iconColor: 'darkseagreen',
                            text: txReceived + ' ' + formatSymbol(amount, data.symbol),
                            tooltip: from,
                        });
                    } else {
                        const nftId = data.value;
                        res.push({
                            icon: 'mdi-arrow-left-bold-outline',
                            iconColor: 'darkseagreen',
                            postIcon: 'mdi-eye-outline',
                            postIconColor: 'gray',
                            text: txReceived + ' NFT (' + data.symbol + ')',
                            nftId,
                            symbol: data.symbol,
                            tooltip: from,
                        });
                    }
                }
                break;
            }
            case 'OrderCreated': {
                const data = getMarketEventData(ev.data);
                if (ev.address == address) {
                    {
                        const nftId = data.id;
                        res.push({
                            icon: 'mdi-cart-plus',
                            iconColor: 'deepskyblue',
                            postIcon: 'mdi-eye-outline',
                            postIconColor: 'gray',
                            text: txListed + ' NFT (' + data.baseSymbol + ')',
                            tooltip: txFor + ' ' + formatSymbol('' + data.amount, data.quoteSymbol),
                            nftId,
                            symbol: data.baseSymbol,
                        });
                    }
                }
                break;
            }
            case 'OrderFilled': {
                const data = getMarketEventData(ev.data);
                {
                    const nftId = data.id;
                    res.push({
                        icon: 'mdi-cart-arrow-down',
                        iconColor: 'seagreen',
                        postIcon: 'mdi-eye-outline',
                        postIconColor: 'gray',
                        text: txnftSale + ' (' + data.baseSymbol + ')',
                        tooltip:
                            txFor +
                            ' ' +
                            formatSymbol('' + ((data as any).endAmount != 0 ? (data as any).endAmount : data.amount), data.quoteSymbol),
                        nftId,
                        symbol: data.baseSymbol,
                    });
                }
                // }
                break;
            }
            case 'OrderBid': {
                const data = getMarketEventData(ev.data);
                {
                    const nftId = data.id;
                    res.push({
                        icon: 'mdi-database-plus',
                        iconColor: 'dodgerblue',
                        postIcon: 'mdi-eye-outline',
                        postIconColor: 'gray',
                        text: txBid + ' ' + txAuction + ' (' + data.baseSymbol + ')',
                        tooltip:
                            txFor +
                            ' ' +
                            formatSymbol('' + ((data as any).endAmount != 0 ? (data as any).endAmount : data.amount), data.quoteSymbol),
                        nftId,
                        symbol: data.baseSymbol,
                    });
                }
                // }
                break;
            }
            case 'Infusion': {
                const data = getInfusionEventData(ev.data);
                {
                    if (data.baseSymbol == 'CROWN') ++numInfusionCrownEvents;

                    const nftId = data.TokenID;
                    if (isNFT(data.InfusedSymbol)) {
                        res.push({
                            icon: 'mdi-basket-fill',
                            postIcon: 'mdi-eye-outline',
                            postIconColor: 'gray',
                            text: txInfused + ' NFT (' + data.baseSymbol + ')',
                            tooltip: txWith + ' ' + data.InfusedSymbol + ' NFT',
                            nftId,
                            symbol: data.baseSymbol,
                        });
                    } else {
                        res.push({
                            icon: 'mdi-basket-fill',
                            postIcon: 'mdi-eye-outline',
                            postIconColor: 'gray',
                            text: txInfused + ' NFT (' + data.baseSymbol + ')',
                            tooltip: txWith + ' ' + formatSymbol('' + data.InfusedValue, data.InfusedSymbol),
                            nftId,
                            symbol: data.baseSymbol,
                        });
                    }
                }
                // }
                break;
            }
        }
    }

    if (res.length == 0) {
        res.push({
            text: 'Custom Transaction',
        });
    }

    if (tx.state == 'Fault') {
        res = [
            {
                icon: 'mdi-alert',
                iconColor: 'red',
                text: 'Error in transaction',
            },
        ];
    }

    if (numInfusionCrownEvents > 50) {
        res = [
            {
                icon: 'mdi-crown',
                iconColor: 'green',
                text: 'CROWN distribution',
            },
        ];
    }

    const numEvents = res.length;

    if (res.length > 100) {
        res.length = 100;
        res.push({
            icon: 'mdi-alert',
            iconColor: 'red',
            text: txUnshown + ' (' + (numEvents - 100) + ')',
        });
    }
    return res;
}

const doRefresh = async (ev: CustomEvent | any) => {
    if (!state.settings.hints.activityPullToRefresh) {
        state.settings.hints.activityPullToRefresh = true;
        state.saveSettings();
    }
    console.log('Refreshing transactions!');
    await state.fetchTransactions();

    // Complete the refresher after the data is fetched
    ev.target.complete();
};
</script>

<style lang="css" scoped>
ion-thumbnail {
    width: 80px;
}

.push-to-refresh {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 16px 0 8px 0;
    opacity: 0.6;
    font-size: 1.05rem;
    background-color: var(--ion-color-light-shade);
}
</style>
