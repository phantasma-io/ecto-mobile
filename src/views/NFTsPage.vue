<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-title NFTs

    ion-content(:fullscreen="true")
        NotAvailableContainer(name="NFTs page")
</template>

<script setup lang="ts">
import NotAvailableContainer from '@/components/NotAvailableContainer.vue';
</script>

<style scoped></style>
