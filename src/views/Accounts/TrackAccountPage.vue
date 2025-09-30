<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-buttons(slot="start")
                ion-back-button(defaultHref="/tabs/assets" text="Back")
    ion-content(:fullscreen="true")
        h1.ion-padding(style="padding-left: 32px; font-weight: bolder") Track wallet

        .ion-padding
            ion-textarea(
                label="Address or name (read only wallet)"
                label-placement="floating"
                fill="solid"
                :rows="2"
                @ionInput="setAddressOrName"
            )
            ion-button(expand="block" @click="importReadOnlyWallet") Import read only wallet
</template>

<script setup lang="ts">
import { useGlobalStore } from '@/composables/GlobalStore';
import { useRouter } from 'vue-router';
import { ref } from 'vue';

const state = useGlobalStore();
const router = useRouter();
const addressOrName = ref('');

function setAddressOrName(event: any) {
    console.log('event', event.target);
    addressOrName.value = event.target!.value;
}

function importReadOnlyWallet() {
    console.log('importReadOnlyWallet', addressOrName.value);
    state.addReadOnlyAccount(addressOrName.value);
    router.push('/tabs/assets');
}
</script>
<style scoped></style>
