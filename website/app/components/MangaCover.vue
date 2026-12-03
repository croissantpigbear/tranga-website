<template>
    <div
        class="relative object-contain max-sm:w-[var(--mangacover-width-sm)] max-sm:h-[var(--mangacover-height-sm)] w-(--mangacover-width) h-(--mangacover-height) rounded-lg overflow-clip">
        <div
            v-if="blur"
            class="absolute l-0 t-0 z-10 w-full h-full rounded-lg overflow-clip pointer-events-none"
            style="
                background: linear-gradient(150deg, rgba(245, 169, 184, 0.3) 50%, rgba(91, 206, 250, 0.2));
                box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
                backdrop-filter: blur(2px) brightness(70%);
                -webkit-backdrop-filter: blur(2px) brightness(70%);
            ">
            <p class="p-3 max-sm:text-sm text-xl font-semibold max-h-full overflow-clip text-shadow-lg text-white">
                {{ manga?.name }}
            </p>
        </div>
        <AdultCoverGuard :manga-id="manga.key" class="w-full h-full">
            <FallbackImage :src="coverUrl" :alt="`${manga.name} cover`" class="w-full h-full object-cover" />
        </AdultCoverGuard>
    </div>
</template>

<script setup lang="ts">
import type { components } from '#open-fetch-schemas/api';
type Manga = components['schemas']['Manga'];
type MinimalManga = components['schemas']['MinimalManga'];

const props = defineProps<{ manga: Manga | MinimalManga; blur?: boolean }>();
const config = useRuntimeConfig();
const coverUrl = computed(() => `${config.public.openFetch.api.baseURL}v2/Manga/${props.manga.key}/Cover/Medium`);
</script>
