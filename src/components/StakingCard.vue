<template lang="pug">
.card-container
    .card(
        ref="cardEl"
        :class="{ flipped, 'entry-anim': entryAnim }"
        @click="flipCard"
        style="pointer-events: auto; width: 96%; border-radius: 16px"
    )
        .card-face.card-front(
            style="position: fixed; background: linear-gradient(135deg, hsla(var(--ion-color-primary-h), var(--ion-color-primary-s), 80%, 0.36), rgba(var(--ion-color-primary-rgb), 0.6))"
        )
            ion-card(style="box-shadow: none; background: transparent; padding: 0; margin: 0 -12px; width: 100%")
                ion-card-content(style="margin-top: 0px")
                    ion-card-title(style="font-size: 0.95rem; margin-top: -8px") Your stakes
                    div(style="font-size: 1.25rem; color: var(--ion-color-dark); margin-bottom: 0px; margin-top: -8px")
                        span(style="font-weight: 800; font-size: 2em") {{ stakedSoulFormatted.split('.')[0].replace(' ', ',') }}
                        span(v-if="stakedSoulFormatted.includes('.')" style="font-weight: 800; font-size: 1.5em") .{{ stakedSoulFormatted.split('.')[1] }}
                        span &nbsp;SOUL
                        div(style="float: right; margin-top: -8px; margin-left: -32px") {{ stakedSoulFiatAmount }}
                    div(style="font-size: 1rem; color: var(--ion-text-color-step-200); margin-bottom: 16px; margin-top: -8px") {{ accountDescription }}
                    div(style="padding-bottom: 16px") 

                    ion-button.white-text(
                        shape="round"
                        color="secondary"
                        style="margin-bottom: 8px; height: 32px; width: 100%"
                        @click.stop="$emit('claimKcal')"
                        :disabled="!canClaimKcal"
                    )
                        ion-icon(:icon="downloadOutline" slot="start")
                        span Claim
                        span(style="font-weight: bolder") &nbsp;{{ kcalUnclaimed }}

                    div(style="display: flex; justify-content: space-between; margin-top: 8px; width: 100%")
                        ion-button(
                            fill="outline"
                            shape="round"
                            color="dark"
                            @click.stop="$emit('stakeMoreOpen')"
                            style="margin: 0"
                            :disabled="!canStakeSoul"
                        )
                            svg-icon(type="mdi" :path="mdiBankTransferIn" style="margin-right: 2px")
                            span Stake
                        ion-button(
                            fill="outline"
                            shape="round"
                            color="dark"
                            @click.stop="$emit('unstakeOpen')"
                            style="margin: 0"
                            :disabled="!canUnstakeSoul"
                        )
                            svg-icon(type="mdi" :path="mdiBankTransferOut" style="margin-right: 2px")
                            span Unstake
        .card-face.card-back(
            style="background: linear-gradient(135deg, hsla(var(--ion-color-primary-h), var(--ion-color-primary-s), 80%, 0.36), rgba(var(--ion-color-primary-rgb), 0.6))"
        )
            div(
                style="position: absolute; top: 0; padding: 0px 16px; display: flex; justify-content: flex-start; align-items: center; width: 100%; margin-bottom: 12px"
            )
                div(style="font-weight: 700; font-size: 1.1rem; flex: 1; text-align: left; margin-top: 12px")
                    span(v-if="cardBackPage === 0") KCAL Generation
                    span(v-else-if="cardBackPage === 1") Soulmaster Rewards
                    span(v-else) Page {{ cardBackPage + 1 }}
                div(style="display: flex; gap: 8px")
                    button.arrow-button(
                        type="button"
                        @click.stop="cardBackPage = Math.max(0, cardBackPage - 1)"
                        :disabled="cardBackPage === 0"
                    )
                        ion-icon(:icon="caretBackOutline")
                    button.arrow-button(
                        type="button"
                        @click.stop="cardBackPage = Math.min(cardBackPages.length - 1, cardBackPage + 1)"
                        :disabled="cardBackPage === cardBackPages.length - 1"
                    )
                        ion-icon(:icon="caretForwardOutline")
            // Page content
            div(v-if="cardBackPage === 0" style="margin-top: 24px")
                div(style="font-size: 1.1rem; color: var(--ion-color-dark); margin-bottom: 24px; text-align: center")
                    span(style="font-weight: bold; font-size: 1em")
                        | {{ stakedSoulFormatted.split('.')[0].replace(' ', ',') }}
                    span(style="font-size: 0.7em; font-weight: bold; margin-left: 2px")
                        | &nbsp;SOUL
                    span(style="font-size: 1em; margin: 0 6px")
                        | &amp;
                    span(style="font-weight: bold; font-size: 1em")
                        | {{ crownCount }}
                    span(style="font-size: 0.7em; font-weight: bold; margin-left: 2px")
                        | &nbsp;CROWN
                    span(style="font-size: 0.8em; margin: 0 3px")
                        | ({{ Math.min(20, crownCount) * 5 }}% boost)

                //- KCAL Generation Grid
                .kcal-grid(
                    style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; align-items: center; font-size: 1.05rem; margin-bottom: 0"
                )
                    // Header Row
                    div(style="font-weight: bold; text-align: center") Per hour
                    div(style="font-weight: bold; text-align: center") Per day
                    div(style="font-weight: bold; text-align: center") Per month

                    // KCAL Generation Row
                    div(style="text-align: center; font-size: 0.9em") {{ calculateKCALProduction(stakedSoul, crownCount).hourly }}
                        span(style="font-size: 0.7em; font-weight: bold") &nbsp;KCAL
                    div(style="text-align: center; font-size: 0.9em") {{ calculateKCALProduction(stakedSoul, crownCount).daily }}
                        span(style="font-size: 0.7em; font-weight: bold") &nbsp;KCAL
                    div(style="text-align: center; font-size: 0.9em") {{ calculateKCALProduction(stakedSoul, crownCount).monthly }}
                        span(style="font-size: 0.7em; font-weight: bold") &nbsp;KCAL

                    // Approx TX Row
                    div(style="text-align: center; font-style: italic") ~{{ (calculateKCALProduction(stakedSoul, crownCount).hourly / 0.002).toFixed(0) }}
                        span(style="font-size: 0.7em; font-weight: bold") &nbsp;TXs

                    div(style="text-align: center") ~{{ (calculateKCALProduction(stakedSoul, crownCount).daily / 0.002).toFixed(0) }}
                        span(style="font-size: 0.7em; font-weight: bold") &nbsp;TXs
                    div(style="text-align: center") ~{{ (calculateKCALProduction(stakedSoul, crownCount).monthly / 0.002).toFixed(0) }}
                        span(style="font-size: 0.7em; font-weight: bold") &nbsp;TXs

            div(v-else-if="cardBackPage === 1" style="margin-top: 12px")
                div(style="font-size: 1.1rem; color: var(--ion-color-dark); margin: 8px")
                    div(style="font-weight: bolder; font-size: 3.4rem") {{ soulmastersCount !== null ? soulmastersCount : 'Loading...' }}
                    div Soulmasters
                    div(style="padding: 10px")
                    div Earn
                    div(style="font-size: 1.5rem; font-weight: bold; color: var(--ion-color-dark)") 
                        span ~{{ estimatedSoulmasterRewards }}&nbsp;
                        span(style="font-size: 1rem; font-weight: bold") SOUL
                        span(style="font-size: 1rem; font-weight: normal") &nbsp; per full month

        .card_shine
        .card_glare
</template>

<script setup lang="ts">
import { useGlobalStore } from '@/composables/GlobalStore';
import { moonOutline, sunnyOutline } from 'ionicons/icons';
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { formatBalance, formatNumber } from '@/utils/utils';
import { downloadOutline, caretBackOutline, caretForwardOutline } from 'ionicons/icons';
import SvgIcon from '@jamescoyle/vue-icon';
import { mdiBankTransferIn, mdiBankTransferOut } from '@mdi/js';

const state = useGlobalStore();

const isDarkTheme = computed(() => state.settings.theme == 'dark');
const themeIcon = computed(() => (isDarkTheme.value ? moonOutline : sunnyOutline));

const toggleTheme = () => {
    state.setTheme(isDarkTheme.value ? 'light' : 'dark');
};

const flipped = ref(false);
const entryAnim = ref(true);

const target = ref(null);
const isVisible = ref(false);
let observer;

// Debug info
const debugInfo = ref('');

// Use Vue template ref for card element
const cardEl = ref<HTMLElement | null>(null);
let scrollTimeout: number | undefined;
let lastScrollY = 0;
let lastTouchY = 0;
let lastTouchX = 0;
let lastTouchTime = 0;

let cardGlareOpacity = 0;

// --- Smooth rotateX state ---
const currentRotateX = ref(0);
let targetRotateX = 0;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const crownCount = computed(() => state.account?.balances.find(b => b.symbol === 'CROWN')?.ids?.length || 0);

const stakedSoul = computed(() => {
    const stake = state.account?.stake || '0';
    return parseFloat(formatBalance(stake, 8, 5).replace(/,/gi, ''));
});

const stakedSoulFormatted = computed(() => {
    const stake = state.account?.stake || '0';
    return formatBalance(stake, 8);
});
const stakedSoulFiatAmount = computed(() => {
    const stake = state.account?.stake || '0';
    const val = parseFloat(formatBalance(stake, 8, 5).replace(/,/gi, ''));
    const rate = state.getRate('SOUL');
    if (rate >= 0) {
        return state.currencySymbol + formatNumber((val * rate).toFixed(1));
    }
    return '';
});
const kcalUnclaimed = computed(() =>
    !state.account || !state.account.unclaimed ? '0 KCAL' : formatBalance(state.account.unclaimed, 10) + ' KCAL'
);
const canStakeSoul = computed(() => {
    return (
        state.account &&
        !state.accountIsReadOnly(state.account.address) &&
        parseFloat(formatBalance(state.account.balances.find(b => b.symbol === 'SOUL')?.amount || '0', 8, 5)) > 0
    );
});
const canUnstakeSoul = computed(() => {
    return (
        state.account && !state.accountIsReadOnly(state.account.address) && parseFloat(formatBalance(state.account.stake || '0', 8, 5)) > 0
    );
});
const canClaimKcal = computed(() => {
    return (
        state.account &&
        !state.accountIsReadOnly(state.account.address) &&
        parseFloat(formatBalance(state.account.unclaimed || '0', 10, 5)) > 0
    );
});

const accountDescription = computed(() => {
    if (!state.account) return '';
    let desc = '';
    if (parseInt(state.account.stake || '0') / Math.pow(10, 8) > 50000) {
        desc = 'Soulmaster';
        const crowns = state.account.balances.find(balance => balance.symbol === 'CROWN')?.ids?.length || 0;
        if (crowns && crowns > 0) {
            desc += ` with ${crowns} CROWN${crowns > 1 ? 's' : ''}`;
        }
    }
    return desc;
});

function calculateKCALProduction(soulStaked, crownsOwned) {
    const baseKCALPerSoulPerDay = 0.002;
    const crownBoostPerCrown = 0.05; // 5% boost per crown
    const maxCrowns = 20;

    // Cap crowns at 20 for boost calculation
    const effectiveCrowns = Math.min(crownsOwned, maxCrowns);
    const totalBoostMultiplier = 1 + effectiveCrowns * crownBoostPerCrown;

    // Daily KCAL production
    const dailyKCAL = soulStaked * baseKCALPerSoulPerDay * totalBoostMultiplier;

    // Hourly and Monthly calculations
    const hourlyKCAL = dailyKCAL / 24;
    const monthlyKCAL = dailyKCAL * 30; // Approximate month

    return {
        hourly: hourlyKCAL.toFixed(4) as any,
        daily: dailyKCAL.toFixed(3) as any,
        monthly: monthlyKCAL.toFixed(2) as any,
    };
}

const estimatedSoulmasterRewards = computed(() => {
    if (soulmastersCount.value === null) return null;
    return (125000 / soulmastersCount.value).toFixed(1);
});
const soulmastersCount = ref<number | null>(null);

// Fetch Soulmasters count from Phantasma API
async function getSoulmastersCount(): Promise<number | null> {
    try {
        const res = await fetch(
            'https://api-explorer.phantasma.info/api/v1/organizations?organization_name=masters&with_creation_event=1&with_address=1&with_total=1',
            {
                headers: {
                    accept: 'application/json, text/plain, */*',
                },
                method: 'GET',
                mode: 'cors',
                credentials: 'omit',
            }
        );
        if (!res.ok) return null;
        const data = await res.json();
        if (data && data.organizations && data.organizations.length > 0) {
            return data.organizations[0].size;
        }
        return null;
    } catch (e) {
        return null;
    }
}

const handleTouchMove = (e: TouchEvent) => {
    if (!cardEl.value) return;
    if (entryAnim.value) entryAnim.value = false;
    const touch = e.touches[0];
    const cardRect = cardEl.value.getBoundingClientRect();
    // Get touch position relative to card top/left
    const x = touch.clientX - cardRect.left;
    const y = touch.clientY - cardRect.top;
    const cardWidth = cardRect.width == 0 ? 1 : cardRect.width;
    const cardHeight = cardRect.height == 0 ? 1 : cardRect.height;
    // Calculate percentage positions for gradient
    const gradientX = Math.round((x / cardWidth) * 100);
    const gradientY = Math.round((y / cardHeight) * 100);

    // set --posx and --posy for holo effect
    cardEl.value.style.setProperty('--posx', `${gradientX}%`);
    cardEl.value.style.setProperty('--posy', `${gradientY}%`);

    cardEl.value.style.setProperty('--pointer-x', `${gradientX}%`);
    cardEl.value.style.setProperty('--pointer-y', `${gradientY}%`);

    // Clamp pointer-from-left and pointer-from-top between 0 and 1
    const pointerFromLeft = Math.max(0, Math.min(1, x / cardWidth));
    const pointerFromTop = Math.max(0, Math.min(1, y / cardHeight));
    cardEl.value.style.setProperty('--pointer-from-left', pointerFromLeft.toString());
    cardEl.value.style.setProperty('--pointer-from-top', pointerFromTop.toString());

    cardGlareOpacity = lerp(cardGlareOpacity, 0.7, 0.1);
    cardEl.value.style.setProperty('--card-glare-opacity', cardGlareOpacity.toString());

    // Get touch position relative to card center
    const normX = (x - cardRect.width / 2) / (cardRect.width / 2);
    const normY = (y - cardRect.height / 2) / (cardRect.height / 2);
    // Y rotation based on X, Z rotation based on Y
    const rotateY = normX * 15; // -15deg to 15deg
    const rotateZ = normY * 1; // -1deg to 1deg
    // X momentum based on vertical swipe speed
    const now = Date.now();
    let instantRotateX = 0;
    if (lastTouchTime) {
        const dt = now - lastTouchTime;
        const dy = touch.clientY - lastTouchY;
        instantRotateX = Math.max(-16, Math.min(16, (dy / dt) * 400));
    }
    targetRotateX = instantRotateX;
    // Interpolate currentRotateX toward targetRotateX
    currentRotateX.value = lerp(currentRotateX.value, targetRotateX, 0.25);
    // debugInfo.value = `x: ${x.toFixed(1)}, y: ${y.toFixed(1)}, gradientX: ${gradientX}, gradientY: ${gradientY}, rotX: ${currentRotateX.value.toFixed(2)}, rotY: ${rotateY.toFixed(2)}, rotZ: ${rotateZ.toFixed(2)}\ncardRect: {left: ${cardRect.left.toFixed(1)}, top: ${cardRect.top.toFixed(1)}, width: ${cardRect.width.toFixed(1)}, height: ${cardRect.height.toFixed(1)}}`;
    cardEl.value.style.transform = `rotateY(${flipped.value ? 180 : 0}deg) rotateX(${currentRotateX.value}deg) rotateZ(${rotateZ}deg) rotateY(${rotateY}deg)`;
    lastTouchY = touch.clientY;
    lastTouchX = touch.clientX;
    lastTouchTime = now;
    // Clear momentum timer
    if (scrollTimeout) clearTimeout(scrollTimeout);
};

const handleTouchEnd = () => {
    if (!cardEl.value) return;
    if (entryAnim.value) entryAnim.value = false;
    // After touch ends, animate X back to 0 smoothly
    targetRotateX = 0;
    // Interpolate currentRotateX toward 0 for a few frames
    const settle = () => {
        currentRotateX.value = lerp(currentRotateX.value, 0, 0.2);
        cardGlareOpacity = lerp(cardGlareOpacity, 0.4, 0.15);
        cardEl.value!.style.setProperty('--card-glare-opacity', cardGlareOpacity.toString());
        cardEl.value!.style.transform = `rotateY(${flipped.value ? 180 : 0}deg) rotateX(${currentRotateX.value}deg) rotateZ(0deg)`;
        if (Math.abs(currentRotateX.value) > 0.5) {
            setTimeout(settle, 16);
        } else {
            currentRotateX.value = 0;
            cardEl.value!.style.transform = `rotateY(${flipped.value ? 180 : 0}deg) rotateX(0deg) rotateZ(0deg)`;
        }
    };
    settle();
    cardEl.value.style.transition = 'transform 0.5s cubic-bezier(.23,1,.32,1)';
    cardEl.value.style.transform = `rotateY(${flipped.value ? 185 : 5}deg) rotateX(0deg) rotateZ(0deg)`;
    setTimeout(() => {
        if (!cardEl.value) return;
        cardEl.value.style.transform = `rotateY(${flipped.value ? 180 : 0}deg) rotateX(0deg) rotateZ(0deg)`;
        cardEl.value.style.transition = '';
    }, 350);
};

const updateCardTransform = () => {
    if (!cardEl.value) return;
    cardEl.value.style.transform = `rotateY(${flipped.value ? 180 : 0}deg) rotateX(${currentRotateX.value}deg) rotateZ(0deg)`;
};

const flipCard = () => {
    flipped.value = !flipped.value;
    if (entryAnim.value) entryAnim.value = false;
    updateCardTransform();
};

function handleIntersect(entries) {
    entries.forEach(entry => {
        isVisible.value = entry.isIntersecting;
    });
}

const cardBackPage = ref(0);
const cardBackPages = ref([{ title: 'KCAL Generation' }, { title: 'Soulmaster Rewards' }]);

onMounted(async () => {
    observer = new IntersectionObserver(handleIntersect, {
        root: null, // viewport
        threshold: 0.1, // 10% visibility
    });

    if (target.value) {
        observer.observe(target.value);
    }
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    updateCardTransform();

    // Fetch soulmasters count
    soulmastersCount.value = await getSoulmastersCount();
});

onUnmounted(() => {
    if (target.value) {
        observer.unobserve(target.value);
    }
    window.removeEventListener('touchmove', handleTouchMove);
    window.removeEventListener('touchend', handleTouchEnd);
});
</script>

<style scoped>
.card-container {
    margin-top: 8px;
    perspective: 800px;
    display: flex;
    align-items: center;
    min-height: 248px;
    flex-direction: column;
}
.card.entry-anim {
    animation: cardEntryAnim 12s cubic-bezier(0.4, 2, 0.3, 1);
}
.card {
    width: 90%;
    min-height: 240px;
    position: relative;
    transform-style: preserve-3d;
    transition: transform 0.8s cubic-bezier(0.23, 1, 0.32, 1);
    cursor: pointer;
    background: linear-gradient(135deg, #e0eafc30 0%, #cfdef340 100%);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
    will-change: transform;
}

@keyframes cardEntryAnim {
    0%,
    100% {
        transform: rotateZ(0deg) rotateX(0deg) rotateY(0deg);
    }
    5%,
    8% {
        transform: rotateZ(0deg) rotateX(1.5deg) rotateY(-5deg);
    }
    13%,
    16% {
        transform: rotateZ(0deg) rotateX(-2.25deg) rotateY(8deg);
    }
    35%,
    38% {
        transform: rotateZ(0.75deg) rotateX(3deg) rotateY(5deg);
    }
    55% {
        transform: rotateZ(-0.75deg) rotateX(-3deg) rotateY(-6.75deg);
    }
}
.card.flipped {
    transform: rotateY(180deg);
}
.card-face {
    position: absolute;
    width: 100%;
    height: 100%;
    backface-visibility: hidden;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    font-size: 1.5rem;
    /* background: #e0eafc; */
    border-radius: 12px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}
.card-back {
    transform: rotateY(180deg);
}
button {
    margin-top: 1rem;
    padding: 0.5rem 1rem;
    font-size: 1rem;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    background-color: #007bff;
    color: #fff;
    transition: background-color 0.3s ease;
}
button:hover {
    background-color: #0056b3;
}

.card_shine,
.card_glare {
    pointer-events: none;
    border-radius: 16px;
    will-change: transform, opacity, background-image, background-size, background-position;
    /* will-change: transform, opacity, background-image, background-size, background-position, background-blend-mode, filter; */
}

.card {
    --pointer-x: 50%;
    --pointer-y: 50%;
    --pointer-from-left: 0.5;
    --pointer-from-top: 0.5;
    --pointer-from-center: 0.5;
    --foil-brightness: 0.55;
    --card-glare-opacity: 0.4;
}

.card .card_shine {
    background-image:
        radial-gradient(circle at var(--pointer-x) var(--pointer-y), #fff 5%, #000 50%, #fff 80%),
        linear-gradient(-45deg, #000 15%, #fff, #000 85%), url('/holo-foil.jpg');
    background-blend-mode: soft-light, difference;
    background-size:
        120% 120%,
        200% 200%,
        cover;
    background-position:
        center center,
        calc((100% * var(--pointer-from-left))) calc((100% * var(--pointer-from-top))),
        center center;
    filter: brightness(var(--foil-brightness)) contrast(1.5) saturate(1);
    mix-blend-mode: color-dodge;
    opacity: calc(0.3 * var(--card-glare-opacity) * var(--card-glare-opacity));

    position: absolute;
    inset: 0;
    z-index: 2;
    transition: opacity 0.5s cubic-bezier(0.23, 1, 0.32, 1);
}

.card_glare {
    transform: translateZ(1.41px);
    background-image: radial-gradient(
        farthest-corner circle at var(--posx) var(--posy),
        hsla(0, 0%, 100%, 0.8) 10%,
        hsla(0, 0%, 100%, 0.65) 20%,
        hsla(0, 0%, 0%, 0.5) 90%
    );
    opacity: var(--card-glare-opacity);
    mix-blend-mode: overlay;
    overflow: hidden;

    position: absolute;
    inset: 0;
    z-index: 2;
    transition: opacity 0.5s cubic-bezier(0.23, 1, 0.32, 1);
}

.arrow-button {
    border-radius: 50%;
    padding: 0;
    width: 40px;
    height: 40px;
    font-size: 1.5rem;
    background: transparent;
    border: 2px solid var(--ion-color-primary-step-500);
    color: var(--ion-color-primary-step-500);
    display: flex;
    align-items: center;
    justify-content: center;
    transition:
        background 0.2s,
        color 0.2s;
}
.arrow-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
.arrow-button:hover:not(:disabled) {
    background: rgba(var(--ion-color-primary-rgb), 0.3);
}

.arrow-button:hover:disabled {
    background: rgba(var(--ion-color-primary-rgb), 0.1);
}
</style>
