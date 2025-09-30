<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-title Swaps
    ion-content(:fullscreen="true")
        ion-header(collapse="condense")
            ion-toolbar
                ion-title(size="large") Swaps
        NotAvailableContainer(name="Swaps page")
</template>

<script setup lang="ts">
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent } from '@ionic/vue';
import NotAvailableContainer from '@/components/NotAvailableContainer.vue';
</script>
