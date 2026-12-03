<template>
    <!-- Looks dropped: a warning. Otherwise a small, folded-away status line (with "Check now"). -->
    <UAlert v-if="entry && showWarning" :color="entry.verdict === 'Dropped' ? 'warning' : 'info'" variant="subtle" :icon="icon" :title="title">
        <template #description>
            <div class="flex flex-col gap-2">
                <p>{{ entry.reason }}</p>
                <p class="text-xs opacity-80">{{ facts }}</p>
                <div class="flex flex-row flex-wrap gap-2">
                    <UButton
                        size="xs"
                        :color="entry.verdict === 'Dropped' ? 'warning' : 'info'"
                        variant="solid"
                        icon="i-lucide-search"
                        :to="`/search?q=${encodeURIComponent(entry.mangaName)}&return=${encodeURIComponent(`/manga/${entry.mangaId}`)}`">
                        Find on another website
                    </UButton>
                    <UButton
                        v-if="entry.mangaUpdatesUrl"
                        size="xs"
                        color="neutral"
                        variant="outline"
                        icon="i-lucide-external-link"
                        :href="entry.mangaUpdatesUrl"
                        target="_blank"
                        external>
                        Releases on MangaUpdates
                    </UButton>
                    <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-refresh-cw" :loading="checking" @click="check">
                        Check again
                    </UButton>
                    <UButton v-if="entry.verdict === 'Dropped'" size="xs" color="neutral" variant="ghost" icon="i-lucide-eye-off" loading-auto @click="hide">
                        Hide this
                    </UButton>
                </div>
            </div>
        </template>
    </UAlert>
    <div v-else-if="loaded" class="flex flex-row flex-wrap items-center gap-x-2 gap-y-1 px-1 text-xs text-muted">
        <UIcon name="i-lucide-languages" class="size-4 shrink-0" />
        <span class="min-w-0">
            <template v-if="entry">Translation: {{ entry.reason }} <span class="text-dimmed">(checked {{ checkedText }})</span></template>
            <template v-else>Translation progress not checked yet.</template>
        </span>
        <UButton size="xs" variant="link" color="neutral" class="p-0" :loading="checking" @click="check">Check now</UButton>
    </div>
</template>

<script setup lang="ts">
import type { TranslationWatchEntry } from '~/composables/useTranslationWatch';

const props = defineProps<{ mangaId: string }>();
const api = useTrangaApi();
const toast = useToast();
const { refresh: refreshList, dismiss } = useTranslationWatch();

const entry = ref<TranslationWatchEntry | null>(null);
const loaded = ref(false);
const checking = ref(false);

async function load() {
    try {
        entry.value = (await api.call<TranslationWatchEntry | undefined>(`v2/TranslationWatch/${encodeURIComponent(props.mangaId)}`)) ?? null;
        loaded.value = true;
    } catch {
        entry.value = null;
        loaded.value = false; // older API: show nothing
    }
}
watch(() => props.mangaId, load, { immediate: true });

const showWarning = computed(
    () => !!entry.value && ((entry.value.verdict === 'Dropped' && !entry.value.dismissed) || entry.value.verdict === 'Behind')
);
const icon = computed(() => (entry.value?.verdict === 'Dropped' ? 'i-lucide-languages' : 'i-lucide-git-compare-arrows'));
const title = computed(() => (entry.value?.verdict === 'Dropped' ? 'Translation probably dropped' : 'Your websites are behind'));

const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const facts = computed(() => {
    const e = entry.value;
    if (!e) return '';
    const parts: string[] = [];
    if (e.originalStatus) parts.push(`Japan: ${e.originalStatus}${e.originalChapters ? ` (${e.originalChaptersEstimated ? '≈ ' : ''}${num(e.originalChapters)} chapters)` : ''}`);
    if (e.translatedChapter) parts.push(`translated up to chapter ${num(e.translatedChapter)}`);
    if (e.lastTranslationUtc)
        parts.push(`last translated chapter ${new Date(e.lastTranslationUtc).toLocaleDateString()}${e.lastTranslationBy ? ` by ${e.lastTranslationBy}` : ''}`);
    return parts.join(' · ');
});

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const checkedText = computed(() => {
    if (!entry.value) return '';
    const days = Math.round((new Date(entry.value.checkedUtc).getTime() - Date.now()) / 864e5);
    return rtf.format(days, 'day');
});

async function check() {
    checking.value = true;
    try {
        entry.value = await api.call<TranslationWatchEntry>(`v2/TranslationWatch/${encodeURIComponent(props.mangaId)}/Check`, { method: 'POST' });
        loaded.value = true;
        await refreshList();
    } catch (e) {
        toast.add({ title: "Couldn't check the translation", description: api.messageOf(e), color: 'error', icon: 'i-lucide-circle-x' });
    } finally {
        checking.value = false;
    }
}
async function hide() {
    await dismiss(props.mangaId);
    if (entry.value) entry.value.dismissed = true;
}
</script>
