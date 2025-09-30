<template lang="pug">
ion-page
    ion-header
        ion-toolbar
            ion-buttons(slot="start")
                ion-back-button(defaultHref="/tabs/assets" text="Back")

    ion-content(:fullscreen="true")
        .ion-padding
        h1(style="padding-left: 32px; font-weight: bolder") Manage Accounts
        div(style="padding: 32px") Click to edit or drag an drop to change your account order
        ion-list(:inset="true")
            ion-reorder-group(:disabled="false" @ionItemReorder="handleReorder($event)")
                ion-item(v-for="account in state.allAccounts" :key="account.address" :button="true" @click="editAccount(account)")
                    AccountAvatar(:account="account")
                    ion-label {{ account.name }}
                        p {{ formatAddress(account.address) }}
                    ion-reorder

        ion-button.ion-padding(expand="block" fill="outline" router-link="/addAccount")
            svg-icon(type="mdi" :path="mdiAccountPlusOutline" style="margin-right: 32px")
            ion-label Add Account

    ion-modal(
        ref="editAvatarModal"
        :is-open="isEditAvatarModalOpen"
        :initial-breakpoint="0.3"
        :breakpoints="[0.3, 0.5]"
        @willDismiss="isEditAvatarModalOpen = false"
    )
        ion-content.ion-padding
            p Select your wallet color
            ColorPicker(:valueModel="avatarColor" @update:modelValue="val => { setAvatarColor(val); }")

    ion-modal(ref="exportModal" :is-open="isExportModalOpen")
        ion-header
            ion-toolbar
                ion-buttons(slot="start")
                    ion-button(@click="isExportModalOpen = false") Cancel
        ion-content.ion-padding
            h1(style="padding-left: 32px; font-weight: bolder") Export Account
            .ion-padding Private key in WIF format
            ion-item
                ion-textarea(label="WIF" placement="float" :value="wif")
                    ion-button(slot="end" fill="clear" color="medium")
                        ion-icon(:icon="copy" style="margin-left: 4px")

            .ion-padding
            ion-button.ion-padding(expand="block" color="primary" @click="isExportModalOpen = false")
                | DONE
</template>

<script setup lang="ts">
import {
    IonPage,
    IonHeader,
    IonToolbar,
    IonContent,
    IonBackButton,
    IonList,
    IonItem,
    IonReorder,
    IonReorderGroup,
    IonLabel,
    IonButtons,
    IonButton,
    IonIcon,
    IonTextarea,
} from '@ionic/vue';
import { copy } from 'ionicons/icons';
import { useGlobalStore } from '@/composables/GlobalStore';
import { formatAddress } from '@/utils/utils';
import { type Account } from '@/phantasma-sdk-ts';
import { mdiAccountPlusOutline } from '@mdi/js';

import { ref } from 'vue';
import { actionSheetController } from '@ionic/vue';
import AccountAvatar from '@/components/AccountAvatar.vue';
import { getWif, showToastError } from '@/utils/ui';
import ColorPicker from '@/components/ColorPicker.vue';

const wif = ref('');
const isExportModalOpen = ref(false);
const isEditAvatarModalOpen = ref(false);

const avatarColor = ref('#ff0000');

let editedAccount: Account | null = null;

function moveItem(array: any[], fromIndex: number, toIndex: number) {
    const item = array.splice(fromIndex, 1)[0]; // Remove item from original position
    array.splice(toIndex, 0, item); // Insert item at new position
    return array;
}

const editAccount = (account: Account) => {
    console.log('editAccount', account);
    editedAccount = account;

    const openActionSheet = async () => {
        const actionSheet = await actionSheetController.create({
            header: 'Account Options',
            buttons: [
                {
                    text: 'Edit Avatar',
                    icon: 'person-circle',
                    handler: () => {
                        console.log('Edit Avatar clicked');
                        isEditAvatarModalOpen.value = true;
                    },
                },
                {
                    text: 'Move Up',
                    icon: 'arrow-up',
                    handler: () => {
                        console.log('Move Up clicked');
                    },
                },
                {
                    text: 'Move Down',
                    icon: 'arrow-down',
                    handler: () => {
                        console.log('Move Down clicked');
                    },
                },
                {
                    text: 'Export Account',
                    icon: 'qr-code-outline',
                    handler: async () => {
                        console.log('Export Account clicked');
                        wif.value = (await getWif()) ?? '';
                        console.log('wif', wif.value);
                        if (wif.value == '') {
                            showToastError('No WIF found for this account.');
                            return;
                        }
                        console.log('Open export modal');
                        isExportModalOpen.value = true;
                    },
                    disabled: state.accountIsReadOnly(account.address),
                },
                {
                    text: 'Remove',
                    role: 'destructive',
                    icon: 'trash',
                    handler: () => {
                        console.log('Remove clicked');
                        state.removeAccount(account.address);
                    },
                },
                {
                    text: 'Cancel',
                    role: 'cancel',
                    icon: 'close',
                    handler: () => {
                        console.log('Cancel clicked');
                    },
                },
            ],
        });
        await actionSheet.present();
    };

    openActionSheet();
};

function setAvatarColor(color: string) {
    console.log('setAvatarColor', color);
    avatarColor.value = color;
    if (editedAccount) state.updateAccountColor(editedAccount?.address, color);
}

const handleReorder = (event: CustomEvent) => {
    // The `from` and `to` properties contain the index of the item
    // when the drag started and ended, respectively
    console.log('Dragged from index', event.detail.from, 'to', event.detail.to);

    moveItem(state.accounts, event.detail.from, event.detail.to);
    state.setCurrentAddress(state.currentAddress); // trigger save

    // Finish the reorder and position the item in the DOM based on
    // where the gesture ended. This method can also be called directly
    // by the reorder group
    event.detail.complete();
};

const state = useGlobalStore();
</script>
<style scoped></style>
