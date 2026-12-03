<template>
    <!-- Other websites that have the series, with how far they are and a button to add them -->
    <div class="flex flex-col gap-1.5">
        <template v-if="entry.alternatives?.length">
            <p class="text-xs font-medium">Also on your other websites:</p>
            <div v-for="a in entry.alternatives" :key="a.website" class="flex flex-row flex-wrap items-center gap-2 text-xs">
                <UIcon :name="ahead(a) ? 'i-lucide-trending-up' : 'i-lucide-equal'" :class="['size-4 shrink-0', ahead(a) ? 'text-success' : 'opacity-60']" />
                <span class="font-medium">{{ a.website }}</span>
                <span class="opacity-80">
                    {{ a.highestChapter ? `up to Ch. ${num(a.highestChapter)}` : 'no chapters found' }}
                    ({{ a.chapters }} chapters<template v-if="a.name !== entry.mangaName">, as “{{ a.name }}”</template>)
                </span>
                <UButton v-if="a.url" size="xs" variant="link" color="neutral" class="p-0" :href="a.url" target="_blank" external>Open</UButton>
                <UButton size="xs" variant="soft" icon="i-lucide-plus" loading-auto @click="emit('add', a)">Add website</UButton>
            </div>
        </template>
        <p v-if="entry.alternativesCheckedUtc" class="text-xs opacity-70">
            {{ entry.alternatives?.length ? '' : 'Not found on your other websites. ' }}Searched {{ when }}.
            <UButton size="xs" variant="link" color="neutral" class="p-0" :loading="searching" @click="emit('search')">Search again</UButton>
        </p>
        <p v-else class="text-xs">
            <UButton size="xs" variant="soft" color="neutral" icon="i-lucide-search" :loading="searching" @click="emit('search')">
                Search your other websites for newer chapters
            </UButton>
            <span v-if="searching" class="ml-2 opacity-70">This can take a minute.</span>
        </p>
    </div>
</template>

<script setup lang="ts">
import type { ElsewhereAlternative, TranslationWatchEntry } from '~/composables/useTranslationWatch';

const props = defineProps<{ entry: TranslationWatchEntry; searching: boolean }>();
const emit = defineEmits<{ search: []; add: [alternative: ElsewhereAlternative] }>();

const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const ahead = (a: ElsewhereAlternative) => (a.highestChapter ?? 0) > (props.entry.trangaChapter ?? 0);
const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const when = computed(() => {
    if (!props.entry.alternativesCheckedUtc) return '';
    const days = Math.round((new Date(props.entry.alternativesCheckedUtc).getTime() - Date.now()) / 864e5);
    return rtf.format(days, 'day');
});
</script>
