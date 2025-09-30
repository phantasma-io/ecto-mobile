<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-buttons(slot="start")
                ion-back-button(defaultHref="/tabs/assets" text="Back")

    ion-content(:fullscreen="true")
        h1.ion-padding(style="padding-left: 32px; font-weight: bolder") Add an account

        p.ion-padding Select an option

        ion-list.ion-padding
            ion-item.button(:router-link="'/createAccount'")
                ion-avatar(slot="start")
                    SvgIcon(type="mdi" :path="mdiPlusBoxMultipleOutline" style="width: 36px; height: 36px; margin-right: 8px")
                ion-label
                    h2 Create new wallets
                    ion-note Generate a new wallet with seed words
                ion-icon(slot="end" name="chevron-forward")
            ion-item.button(:router-link="'/importAccount'")
                ion-avatar(slot="start")
                    SvgIcon(type="mdi" :path="mdiWalletPlusOutline" style="width: 36px; height: 36px; margin-right: 8px")
                ion-label
                    h2 Import existing wallet
                    ion-note Restore a wallet using your seed words or private key
                ion-icon(slot="end" name="chevron-forward")
            ion-item.button(:router-link="'/trackAccount'")
                ion-avatar(slot="start")
                    SvgIcon(type="mdi" :path="mdiEyeLockOutline" style="width: 36px; height: 36px; margin-right: 8px")
                ion-label
                    h2 Track wallet (read only)
                    ion-note View balances and transactions without spending access
                ion-icon(slot="end" name="chevron-forward")
</template>

<script setup lang="ts">
import { IonPage, IonHeader, IonToolbar, IonContent, IonBackButton, IonList, IonItem, IonAvatar, IonLabel, IonIcon } from '@ionic/vue';
import { mdiPlusBoxMultipleOutline, mdiEyeLockOutline, mdiWalletPlusOutline } from '@mdi/js';
import SvgIcon from '@jamescoyle/vue-icon';
</script>
<style scoped></style>
