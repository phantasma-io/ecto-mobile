import { createApp } from 'vue';
import { createPinia } from 'pinia'; // Import Pinia
import App from './App.vue';
import router from './router';

import {
    IonicVue,
    IonPage,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    IonContent,
    IonTitle,
    IonLabel,
    IonAvatar,
    IonBadge,
    IonRefresher,
    IonRefresherContent,
    IonTabBar,
    IonTabButton,
    IonTabs,
    IonRouterOutlet,
    IonItem,
    IonItemDivider,
    IonGrid,
    IonRow,
    IonCol,
    IonList,
    IonReorder,
    IonReorderGroup,
    IonTextarea,
    IonNote,
    IonSkeletonText,
    IonInput,
    IonModal,
    IonChip,
    IonCard,
    IonCardContent,
    IonSpinner,
    IonProgressBar,
    IonCardTitle,
} from '@ionic/vue';

import VueVirtualScroller from 'vue-virtual-scroller';
import { RecycleScroller } from 'vue-virtual-scroller';

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

/* @import '@ionic/vue/css/palettes/dark.always.css'; */
/* @import '@ionic/vue/css/palettes/dark.class.css'; */
// import '@ionic/vue/css/palettes/dark.system.css';
import '@ionic/vue/css/palettes/dark.class.css';

import 'vue-virtual-scroller/dist/vue-virtual-scroller.css';

/* Theme variables */
import './theme/variables.css';
import { registerIcons } from './utils/icons';
import { useGlobalStore } from './composables/GlobalStore';

const pinia = createPinia(); // Create a Pinia instance

const app = createApp(App).use(IonicVue).use(router).use(VueVirtualScroller).use(pinia);

// Register commonly used Ionic components globally
app.component('IonPage', IonPage);
app.component('IonHeader', IonHeader);
app.component('IonToolbar', IonToolbar);
app.component('IonButtons', IonButtons);
app.component('IonBackButton', IonBackButton);
app.component('IonButton', IonButton);
app.component('IonIcon', IonIcon);
app.component('IonContent', IonContent);
app.component('IonTitle', IonTitle);
app.component('IonLabel', IonLabel);
app.component('IonAvatar', IonAvatar);
app.component('IonBadge', IonBadge);
app.component('IonRefresher', IonRefresher);
app.component('IonRefresherContent', IonRefresherContent);
app.component('IonTabBar', IonTabBar);
app.component('IonTabButton', IonTabButton);
app.component('IonTabs', IonTabs);
app.component('IonItem', IonItem);
app.component('IonItemDivider', IonItemDivider);
app.component('IonNote', IonNote);
app.component('IonReorder', IonReorder);
app.component('IonReorderGroup', IonReorderGroup);
app.component('IonGrid', IonGrid);
app.component('IonRow', IonRow);
app.component('IonCol', IonCol);
app.component('IonList', IonList);
app.component('IonTextarea', IonTextarea);
app.component('IonSkeletonText', IonSkeletonText);
app.component('IonChip', IonChip);
app.component('IonCard', IonCard);
app.component('IonCardTitle', IonCardTitle);
app.component('IonCardContent', IonCardContent);
app.component('IonInput', IonInput);
app.component('IonModal', IonModal);
app.component('IonRouterOutlet', IonRouterOutlet);
app.component('IonSpinner', IonSpinner);
app.component('IonProgressBar', IonProgressBar);

app.component('RecycleScroller', RecycleScroller);

// Register custom icons
registerIcons();

const startTime = performance.now();

router.isReady().then(async () => {
    console.log('router ready in', performance.now() - startTime, 'ms');
    const state = useGlobalStore();
    state.init();
    (window as any).state = state;

    app.mount('#app');
});
