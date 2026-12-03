<template>
    <!-- Blurs an adult series' cover (Settings → Appearance); with "click to show", a click reveals it -->
    <div :class="['relative overflow-clip', hidden && '[&_img]:blur-xl [&_img]:scale-110']">
        <slot />
        <button
            v-if="hidden"
            type="button"
            :class="[
                'absolute inset-0 z-20 flex flex-col items-center justify-center gap-1 bg-black/25 text-white text-xs font-medium',
                clickable ? 'cursor-pointer' : 'cursor-default',
            ]"
            :aria-label="clickable ? 'Show adult cover' : 'Adult cover hidden'"
            :tabindex="clickable ? 0 : -1"
            @click.stop.prevent="clickable && reveal(mangaId)"
            @keydown.enter.stop.prevent="clickable && reveal(mangaId)">
            <UIcon :name="clickable ? 'i-lucide-eye' : 'i-lucide-eye-off'" class="size-7 drop-shadow" />
            <span class="drop-shadow">{{ clickable ? 'Adult · click to show' : 'Adult' }}</span>
        </button>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{ mangaId: string }>();
const { mode, isHidden, reveal } = useAdultCovers();
const hidden = computed(() => isHidden(props.mangaId));
const clickable = computed(() => mode.value === 'click');
</script>
