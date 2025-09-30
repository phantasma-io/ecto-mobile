<template lang="pug">
.color-picker
    button.color-circle(
        v-for="color in colors"
        :key="color"
        :style="{ backgroundColor: color, border: color === modelValue ? '2px solid #333' : '2px solid transparent' }"
        @click="$emit('update:modelValue', color)"
        :aria-label="`Select color ${color}`"
    )
        span.selected-indicator(v-if="color === modelValue")
</template>

<script setup>
import { defineProps, defineEmits } from 'vue';

// const colors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#073b4c'];
// const colors = ['#4A90E2', '#FF6B6B', '#F4C542', '#2ECC71', '#A29BFE', '#596275', '#6C3483', '#D5CABD'];
// const colors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#073b4c', '#8338ec', '#f15bb5', '#ff006e'];

const colors = [
    '#d62828', // rich red
    '#f77f00', // deep orange
    '#43aa8b', // muted teal
    '#3a86ff', // vivid blue
    '#1d3557', // dark navy
    '#6a4c93', // deep violet
    '#9d4edd', // bold purple
    '#ff4d6d', // punchy pink-red
];

defineProps({
    modelValue: {
        type: String,
        required: true,
    },
});

defineEmits(['update:modelValue']);
</script>

<style scoped>
.color-picker {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    align-items: center;
    justify-content: flex-start;
    /* Remove nowrap to allow wrapping */
    /* flex-wrap: nowrap; */
    max-width: 100%; /* Optional: limit width for wrapping effect */
}

.color-circle {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 2px solid transparent;
    cursor: pointer;
    outline: none;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: border 0.2s;
    position: relative;
    padding: 0;
}

.color-circle:focus {
    border-color: #666;
}

.selected-indicator {
    width: 12px;
    height: 12px;
    background: #fff;
    border-radius: 50%;
    border: 2px solid #333;
    position: absolute;
}
</style>
