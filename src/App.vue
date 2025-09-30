<template>
    <ion-app>
        <ion-router-outlet />
    </ion-app>
</template>

<script setup lang="ts">
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { useGlobalStore } from '@/composables/GlobalStore';
import { onBeforeMount, onMounted } from 'vue';

// const state = useGlobalStore()

// onBeforeMount(async () => {
//   console.log('[App] before mount')
//   await state.init()
//   console.log('[App] on before mount... complete!')
// })

// onMounted(async () => console.log('[App] mounted'))
</script>
