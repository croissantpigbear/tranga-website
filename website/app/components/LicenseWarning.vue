<template>
    <UAlert v-if="entry" color="warning" variant="subtle" icon="i-lucide-badge-alert" :title="title">
        <template #description>
            <div class="flex flex-col gap-2">
                <p>
                    <template v-if="entry.removedChapters > 0">
                        {{ entry.removedChapters }} {{ entry.removedChapters === 1 ? 'chapter is' : 'chapters are' }} no longer on MangaDex<template
                            v-if="entry.removedNotDownloaded > 0"
                            >, {{ entry.removedNotDownloaded }} of them not downloaded</template
                        >.
                    </template>
                    MangaDex usually removes fan translations once a series is officially licensed in English, so new chapters may stop
                    coming from there.
                    <template v-if="entry.otherWebsites.length">
                        Tranga also downloads it from {{ entry.otherWebsites.join(', ') }}, which can fill the gaps.
                    </template>
                    <template v-else>Add it from another website to keep it going.</template>
                </p>
                <div class="flex flex-row flex-wrap gap-2">
                    <UButton
                        size="xs"
                        color="warning"
                        variant="solid"
                        icon="i-lucide-search"
                        :to="`/search?q=${encodeURIComponent(entry.mangaName)}&return=${encodeURIComponent(`/manga/${entry.mangaId}`)}`">
                        Find on another website
                    </UButton>
                    <UButton
                        v-if="entry.officialUrl"
                        size="xs"
                        color="warning"
                        variant="outline"
                        icon="i-lucide-external-link"
                        :href="entry.officialUrl"
                        target="_blank"
                        external>
                        Official release
                    </UButton>
                    <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-eye-off" loading-auto @click="dismiss(entry.mangaId)">
                        Hide this
                    </UButton>
                </div>
            </div>
        </template>
    </UAlert>
</template>

<script setup lang="ts">
const props = defineProps<{ mangaId: string }>();
const { byManga, dismiss } = useLicenseWatch();
const entry = computed(() => byManga.value.get(props.mangaId));
const title = computed(() =>
    entry.value?.officialUrl ? 'Officially licensed in English' : 'Chapters removed from MangaDex'
);
</script>
