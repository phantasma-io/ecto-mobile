import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';
import TabsPage from '../views/TabsPage.vue';
import SettingsPage from '@/views/SettingsPage.vue';
import AccountPage from '@/views/Accounts/AddAccountPage.vue';
import ManageAccountsPage from '@/views/Accounts/ManageAccountsPage.vue';

const routes: Array<RouteRecordRaw> = [
    {
        path: '/',
        redirect: '/tabs/assets',
    },
    {
        path: '/settings',
        component: SettingsPage,
    },
    {
        path: '/addAccount',
        component: AccountPage,
    },
    {
        path: '/manageAccounts',
        component: ManageAccountsPage,
    },
    {
        path: '/trackAccount',
        component: () => import('@/views/Accounts/TrackAccountPage.vue'),
    },
    {
        path: '/createAccount',
        component: () => import('@/views/Accounts/CreateAccountsPage.vue'),
    },
    {
        path: '/importAccount',
        component: () => import('@/views/Accounts/ImportAccountPage.vue'),
    },
    {
        path: '/tabs/',
        component: TabsPage,
        children: [
            {
                path: '',
                redirect: '/tabs/assets',
            },
            {
                path: 'assets',
                component: () => import('@/views/AssetsPage.vue'),
            },
            {
                path: 'nfts/:symbol?',
                component: () => import('@/views/NFTsPage.vue'),
            },
            {
                path: 'swaps',
                component: () => import('@/views/SwapsPage.vue'),
            },
            {
                path: 'activity',
                component: () => import('@/views/ActivityPage.vue'),
            },
        ],
    },
];

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,
});

export default router;
