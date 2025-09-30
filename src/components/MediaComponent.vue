<template lang="pug">
.media-container
    img.media(v-if="isImage && !errored" :src="transformedSrc" :alt="alt" @error="onError")
    video.media(v-else-if="mediaType.startsWith('video') && !errored" :src="transformedSrc" controls @error="onError")
        source(:src="transformedSrc" type="video/mp4")
        | Your browser does not support the video tag.
    img.media(v-else :src="defaultImage" alt="Default media")
</template>

<script setup>
import { ref, computed, toRefs, onMounted } from 'vue';
const props = defineProps({
    src: {
        type: String,
        required: true,
    },
    mediaType: {
        type: String,
        required: true,
        // validator: v => ['image', 'video'].includes(v),
    },
    alt: {
        type: String,
        default: 'Media',
    },
    defaultImage: {
        type: String,
        // 1x1 transparent PNG
        default: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII=',
    },
});

const isImage = computed(() => props.mediaType.startsWith('image') || props.src.endsWith('.png'));

const transformedSrc = computed(() => {
    console.log('Transforming src:', props.src);
    if (props.src && props.src.includes('phantasma.io/')) {
        return props.src.replace('phantasma.io/', 'phantasma.info/');
    }
    if (props.src && props.src.startsWith('ipfs://')) {
        // Use a public IPFS gateway, e.g., https://ipfs.io/ipfs/
        return props.src.replace(/^ipfs:\/\//, 'https://ipfs.io/ipfs/');
    }
    return props.src;
});

onMounted(() => {
    // Ensure the media type is valid
    // console.log('Mounted MediaComponent with props:', props)
});

const errored = ref(false);

function onError(e) {
    console.log('Media error:', props.transformedSrc);
    // errored.value = true
    // if (props.mediaType.startsWith('image') || props.mediaType.startsWith('video')) {
    //     e.target.src = props.defaultImage
    // }
}
</script>

<style scoped>
.media-container {
    width: 100%;
    height: 100%;
    position: relative;
    overflow: hidden;
    background: #7e7f8206;
    display: flex;
    align-items: center;
    justify-content: center;
}
.media {
    width: 100%;
    height: 100%;
    object-fit: contain;
    /* background: #000; */
    display: block;
}
</style>
