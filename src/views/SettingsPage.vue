<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-buttons(slot="start")
                ion-back-button(defaultHref="/tabs/assets" text="Back")
            ion-title Settings

    ion-content(:fullscreen="true")
        ion-header(collapse="condense")
            ion-toolbar
                ion-title(size="large") Settings

        .ion-padding
            div(style="text-align: center")
                img(src="/ecto.png" style="max-width: 40%")
                h1 Ecto {{ ECM_VERSION }}

        div(style="padding: 32px")
            ion-select(label="Nexus" :value="nexus" fill="solid" label-placement="floating" interface="popover" @ionChange="onNexusChange")
                ion-select-option(v-for="cur in nexusOptions" :value="cur.key") {{ cur.label }}
</template>

<script setup lang="ts">
import { toRef } from 'vue';
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonSelect, IonSelectOption } from '@ionic/vue';
import { useGlobalStore, phantasmaAPI, ECM_VERSION } from '@/composables/GlobalStore';

import { getFiatCurrencies } from '@/utils/currencies';

const state = useGlobalStore();
const { api, setNexus } = phantasmaAPI;

const nexus = toRef(state, 'nexus');

const fiatCurrencies = getFiatCurrencies();
console.log('fiatCurrencies', fiatCurrencies);

const nexusOptions = [
    { key: 'mainnet', label: 'MainNet' },
    { key: 'testnet', label: 'TestNet' },
];

const onCurrencyChange = (event: any) => {
    console.log('onchange', event.detail.value);
    // state.currency = event.detail.value;
};

const onNexusChange = (event: any) => {
    console.log('onchange nexus', event.detail.value);
    state.setNexus(event.detail.value);
    setNexus(event.detail.value);
    console.log('api nexus', api.nexus);

    // refresh all account data if not fetched in last 5 minutes
    state.warmupAllAccountsData();
};
</script>
