<template lang="pug">
ion-page
    ion-tabs
        ion-router-outlet
        ion-tab-bar#bottom-tab-bar(slot="bottom" :translucent="true" mode="ios")
            ion-tab-button(tab="assets" href="/tabs/assets")
                ion-icon(aria-hidden="true" :icon="currentPath === '/tabs/assets' ? home : homeOutline")
                ion-label Assets
            ion-tab-button(tab="nfts" href="/tabs/nfts")
                ion-icon(aria-hidden="true" :icon="currentPath === '/tabs/nfts' ? grid : gridOutline")
                ion-label NFTs
            ion-tab-button(tab="swaps" href="/tabs/swaps")
                ion-icon(aria-hidden="true" :icon="currentPath === '/tabs/swaps' ? swapHorizontal : swapHorizontalOutline")
                ion-label Swaps
            ion-tab-button(tab="activity" href="/tabs/activity")
                ion-icon(aria-hidden="true" :icon="currentPath === '/tabs/activity' ? time : timeOutline")
                ion-label Activity
</template>

<script setup lang="ts">
import { IonTabBar, IonTabButton, IonTabs, IonLabel, IonIcon, IonPage, IonRouterOutlet } from '@ionic/vue';
import { home, homeOutline, grid, gridOutline, swapHorizontal, swapHorizontalOutline, time, timeOutline } from 'ionicons/icons';
import { useRouter } from 'vue-router';
import { computed } from 'vue';

const router = useRouter();

// make the current path reactive through a computed property
const currentPath = computed(() => router.currentRoute.value.path);
</script>
