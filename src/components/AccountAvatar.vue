<template lang="pug">
ion-avatar.ion-margin-end(
    slot="start"
    :style="{ width: '36px', height: '36px', background: accountColor, color: 'white', textAlign: 'center', position: 'relative' }"
)
    span(v-if="account" style="margin-top: 11px; display: inline-block; text-transform: none; font-size: 13px") {{ account.address?.slice(-3) }}
    div(
        v-if="account && accountIsReadOnly"
        style="position: absolute; bottom: -3px; right: -8px; width: 18px; height: 18px; background-color: var(--ion-background-color); border-radius: 50%; color: var(--ion-text-color)"
    )
        svg-icon(type="mdi" :path="mdiLock" :size="18" style="padding: 2px")
</template>

<script setup>
import { computed } from 'vue';
import { mdiLock } from '@mdi/js';
import SvgIcon from '@jamescoyle/vue-icon';
import { useGlobalStore } from '@/composables/GlobalStore';

const state = useGlobalStore();

const props = defineProps(['account']);

const accountIsReadOnly = computed(() => {
    return state.accountIsReadOnly(props.account.address);
});

const accountColor = computed(() => {
    return state.accounts.find(a => a.address === props.account.address)?.color || 'var(--ion-color-secondary)';
});

</script>
