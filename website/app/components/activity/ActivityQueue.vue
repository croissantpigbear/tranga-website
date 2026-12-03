<template>
    <div class="flex flex-col gap-3">
        <div v-if="supported && pausedAll !== undefined" class="flex flex-row flex-wrap items-center gap-2">
            <UAlert
                v-if="pausedAll"
                color="warning"
                variant="subtle"
                icon="i-lucide-pause"
                title="Downloads are paused"
                description="No new chapters start downloading. Chapters already downloading finish."
                class="grow" />
            <span v-else class="grow" />
            <UButton
                :icon="pausedAll ? 'i-lucide-play' : 'i-lucide-pause'"
                :color="pausedAll ? 'primary' : 'neutral'"
                variant="soft"
                :loading="moving === 'all'"
                @click="setPausedAll(!pausedAll)">
                {{ pausedAll ? 'Resume downloads' : 'Pause all downloads' }}
            </UButton>
        </div>
        <ActivityFailures ref="failures" :active="active" @count="(n) => emit('failed', n)" @changed="load" />
        <p v-if="supported === false" class="text-sm text-warning">The download queue needs a newer Tranga API (the download queue update).</p>
        <USkeleton v-else-if="!entries" class="h-40 w-full" />
        <p v-else-if="!entries.length" class="text-sm text-muted">Nothing waiting to download. Every chapter you asked for is downloaded.</p>
        <template v-else>
            <div class="flex flex-row flex-wrap items-center gap-2">
                <span class="text-sm text-muted">Download order</span>
                <USelect
                    :model-value="sort"
                    :items="SORTS"
                    value-key="value"
                    size="sm"
                    class="w-56"
                    :loading="moving === 'sort'"
                    :disabled="!!moving || sort === undefined"
                    @update:model-value="(v) => setSort(v as QueueSort)" />
                <span class="text-xs text-dimmed">{{ SORTS.find((x) => x.value === sort)?.hint }}</span>
            </div>
            <section v-for="g in groups" :key="g.website" class="flex flex-col gap-1.5">
                <h3 class="flex flex-row items-center gap-2 font-medium sticky min-md:top-0 max-md:top-[calc(var(--ui-header-height)+3.25rem)] z-10 bg-default py-1.5">
                    <MangaconnectorIcon
                        v-bind="{ key: g.website, mangaConnectorName: g.website, foreignKey: '', websiteUrl: null, useForDownload: true }"
                        class="pointer-events-none" />
                    {{ g.website }}
                    <span class="text-xs font-normal text-muted">
                        {{ g.items.length }} {{ g.items.length === 1 ? 'series' : 'series' }} · {{ g.chapters }}
                        {{ g.chapters === 1 ? 'chapter' : 'chapters' }} left
                    </span>
                </h3>
                <ol class="flex flex-col divide-y divide-default rounded-lg border border-default">
                    <li v-for="(item, i) in g.items" :key="item.entry.mangaId" class="flex flex-row items-center gap-3 p-2.5">
                        <span class="w-6 text-center text-sm font-medium text-muted shrink-0">{{ i + 1 }}</span>
                        <div class="w-10 shrink-0 rounded overflow-clip">
                            <AdultCoverGuard :manga-id="item.entry.mangaId">
                                <FallbackImage
                                    :src="coverUrl(item.entry.mangaId)"
                                    :alt="`${item.entry.name} cover`"
                                    class="w-full aspect-[2/3] object-cover bg-elevated" />
                            </AdultCoverGuard>
                        </div>
                        <div class="flex flex-col gap-1 min-w-0 grow">
                            <NuxtLink
                                :to="`/manga/${item.entry.mangaId}?return=${encodeURIComponent($route.fullPath)}`"
                                class="font-medium truncate hover:underline">
                                {{ item.entry.name }}
                            </NuxtLink>
                            <div class="flex flex-row flex-wrap items-center gap-1.5 text-xs text-muted">
                                <UBadge v-if="item.entry.paused" size="sm" variant="subtle" color="warning" icon="i-lucide-pause">Paused</UBadge>
                                <UBadge v-if="item.entry.downloading" size="sm" variant="subtle" color="primary" icon="i-lucide-loader">
                                    Downloading {{ item.entry.downloading }}
                                </UBadge>
                                <UBadge
                                    v-else-if="i === g.firstActive && !item.entry.paused && !pausedAll"
                                    size="sm"
                                    variant="subtle"
                                    color="neutral"
                                    icon="i-lucide-clock">
                                    Next
                                </UBadge>
                                <UBadge v-if="item.entry.failed" size="sm" variant="subtle" color="error" icon="i-lucide-triangle-alert">
                                    {{ item.entry.failed }} failed
                                </UBadge>
                                <UBadge v-if="item.entry.retrying" size="sm" variant="subtle" color="warning" icon="i-lucide-rotate-ccw">
                                    {{ item.entry.retrying }} retrying
                                </UBadge>
                                <span>{{ item.chapters }} {{ item.chapters === 1 ? 'chapter' : 'chapters' }} left</span>
                                <span v-if="item.entry.nextChapter" class="text-dimmed">· from Ch. {{ item.entry.nextChapter }}</span>
                                <span v-if="item.others.length" class="text-dimmed">· also from {{ item.others.join(', ') }}</span>
                            </div>
                            <!-- Chapters downloading now, from this website -->
                            <div
                                v-for="job in downloadsOf(item.entry.mangaId, g.website)"
                                :key="job.key"
                                class="flex flex-row flex-wrap items-center gap-x-2 gap-y-0.5 text-xs max-w-xl">
                                <span class="shrink-0 font-medium">Ch. {{ job.chapterNumber }}</span>
                                <UProgress
                                    :model-value="job.progress != null ? Math.round(job.progress * 100) : null"
                                    size="sm"
                                    class="grow min-w-24 basis-24" />
                                <span class="shrink-0 text-muted">{{ job.progressDescription ?? 'Starting' }}</span>
                            </div>
                        </div>
                        <div class="flex flex-row items-center gap-0.5 shrink-0">
                            <UTooltip :text="item.entry.paused ? 'Resume this series' : 'Pause this series'">
                                <UButton
                                    size="xs"
                                    variant="ghost"
                                    :color="item.entry.paused ? 'primary' : 'neutral'"
                                    :icon="item.entry.paused ? 'i-lucide-play' : 'i-lucide-pause'"
                                    :disabled="!!moving"
                                    :loading="moving === `${item.entry.mangaId}:pause`"
                                    :aria-label="item.entry.paused ? 'Resume' : 'Pause'"
                                    @click="setPaused(item.entry.mangaId, !item.entry.paused)" />
                            </UTooltip>
                            <UTooltip text="Download next">
                                <UButton
                                    size="xs"
                                    variant="ghost"
                                    color="neutral"
                                    icon="i-lucide-arrow-up-to-line"
                                    :disabled="i === 0 || !!moving"
                                    :loading="moving === `${item.entry.mangaId}:0`"
                                    aria-label="Download next"
                                    @click="move(item.entry.mangaId, 0)" />
                            </UTooltip>
                            <UTooltip text="Move up">
                                <UButton
                                    size="xs"
                                    variant="ghost"
                                    color="neutral"
                                    icon="i-lucide-chevron-up"
                                    :disabled="i === 0 || !!moving"
                                    aria-label="Move up"
                                    @click="move(item.entry.mangaId, g.items[i - 1]!.index)" />
                            </UTooltip>
                            <UTooltip text="Move down">
                                <UButton
                                    size="xs"
                                    variant="ghost"
                                    color="neutral"
                                    icon="i-lucide-chevron-down"
                                    :disabled="i === g.items.length - 1 || !!moving"
                                    aria-label="Move down"
                                    @click="move(item.entry.mangaId, g.items[i + 1]!.index)" />
                            </UTooltip>
                        </div>
                    </li>
                </ol>
            </section>
            <p class="text-xs text-dimmed">
                Each website downloads its own list in order, alongside the others. Changes apply from the next download round (within a
                minute); chapters already downloading finish first. Moving a series by hand switches the order back to "Manual".
            </p>
        </template>
    </div>
</template>

<script setup lang="ts">
export interface DownloadQueueEntry {
    mangaId: string;
    name: string;
    position: number;
    chaptersLeft: number;
    downloading: number;
    nextChapter?: string | null;
    websites: string[];
    failed?: number;
    retrying?: number;
    paused?: boolean;
    chaptersByWebsite?: Record<string, number>;
}

type QueueSort = 'Manual' | 'Name' | 'FewestLeft' | 'MostLeft';
const SORTS: { value: QueueSort; label: string; hint: string }[] = [
    { value: 'Manual', label: 'Manual (first added first)', hint: 'Move series up and down by hand.' },
    { value: 'Name', label: 'Alphabetical (A–Z)', hint: 'New series slot into place.' },
    { value: 'FewestLeft', label: 'Fewest chapters left', hint: 'Finishes nearly-done series first.' },
    { value: 'MostLeft', label: 'Most chapters left', hint: 'Starts on the biggest backlogs first.' },
];

const props = defineProps<{ active: boolean }>();

// Progress of the chapters downloading now (the same jobs as under "All jobs")
interface DownloadJob {
    key: string;
    type: string;
    state: string;
    mangaId?: string | null;
    chapterNumber?: string | null;
    source?: string | null;
    progress?: number | null;
    progressDescription?: string | null;
}
const downloads = ref<DownloadJob[]>([]);
async function loadDownloads() {
    try {
        const jobs = await api.call<DownloadJob[]>('v2/Activity/Workers', { timeout: 20_000 });
        downloads.value = jobs.filter((j) => j.type === 'DownloadChapterFromMangaconnectorWorker' && j.state === 'Running' && j.mangaId);
    } catch {
        downloads.value = []; // older API: no progress bars
    }
}
/** Downloads of a series from a website (or from any website, if the job doesn't say which) */
const downloadsOf = (mangaId: string, website: string) =>
    downloads.value.filter((j) => j.mangaId === mangaId && (!j.source || j.source === website));
const emit = defineEmits<{ count: [series: number]; failed: [chapters: number]; paused: [all: boolean] }>();
const api = useTrangaApi();
const toast = useToast();
const config = useRuntimeConfig();

const entries = ref<DownloadQueueEntry[]>();
const supported = ref<boolean>();
const moving = ref<string>();
/** undefined with an older API (no pausing) */
const pausedAll = ref<boolean>();
/** undefined with an older API (no sorting) */
const sort = ref<QueueSort>();

// One list per website (a series downloading from two websites is in both), each in download order
interface QueueItem {
    entry: DownloadQueueEntry;
    /** position in the whole queue (for moving) */
    index: number;
    chapters: number;
    others: string[];
}
const groups = computed(() => {
    const byWebsite = new Map<string, QueueItem[]>();
    (entries.value ?? []).forEach((entry, index) => {
        const counts = entry.chaptersByWebsite ?? Object.fromEntries(entry.websites.map((w) => [w, entry.chaptersLeft]));
        const websites = Object.keys(counts).length ? Object.keys(counts) : ['Unknown website'];
        for (const website of websites) {
            const list = byWebsite.get(website) ?? [];
            list.push({ entry, index, chapters: counts[website] ?? entry.chaptersLeft, others: websites.filter((w) => w !== website) });
            byWebsite.set(website, list);
        }
    });
    return [...byWebsite.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([website, items]) => ({
            website,
            items,
            chapters: items.reduce((n, x) => n + x.chapters, 0),
            firstActive: items.findIndex((x) => !x.entry.paused),
        }));
});

const coverUrl = (mangaId: string) => `${config.public.openFetch.api.baseURL}v2/Manga/${mangaId}/Cover/Small`;

let timer: ReturnType<typeof setTimeout> | undefined;
async function load() {
    clearTimeout(timer);
    try {
        entries.value = await api.call<DownloadQueueEntry[]>('v2/DownloadQueue');
        supported.value = true;
        api.call<{ pausedAll: boolean }>('v2/DownloadQueue/Status')
            .then((st) => {
                pausedAll.value = st.pausedAll;
                sort.value = (st as { sort?: QueueSort }).sort;
                emit('paused', st.pausedAll);
            })
            .catch(() => (pausedAll.value = undefined));
        emit('count', entries.value.length);
        // Progress bars only matter while the queue is open and something is downloading
        if (props.active && entries.value.some((e) => e.downloading)) await loadDownloads();
        else downloads.value = [];
    } catch (e) {
        if (api.statusOf(e) === 404 || api.statusOf(e) === 405) {
            supported.value = false;
            return;
        }
    }
    // Quicker while chapters are downloading, so the progress bars move
    timer = setTimeout(load, !props.active ? 30000 : downloads.value.length ? 2000 : 5000);
}
watch(
    () => props.active,
    (a) => a && supported.value !== false && load()
);
onMounted(load);
const failures = ref<{ reload: () => unknown }>();
defineExpose({ reload: () => (load(), failures.value?.reload()) });
onBeforeUnmount(() => clearTimeout(timer));

async function setPaused(mangaId: string, paused: boolean) {
    moving.value = `${mangaId}:pause`;
    try {
        entries.value = await api.call<DownloadQueueEntry[]>(
            `v2/DownloadQueue/${encodeURIComponent(mangaId)}/${paused ? 'Pause' : 'Resume'}`,
            { method: 'POST' }
        );
    } catch (e) {
        toast.add({ title: "Couldn't change that", description: api.messageOf(e), color: 'error', icon: 'i-lucide-circle-x' });
        load();
    } finally {
        moving.value = undefined;
    }
}

async function setPausedAll(paused: boolean) {
    moving.value = 'all';
    try {
        const st = await api.call<{ pausedAll: boolean }>(`v2/DownloadQueue/${paused ? 'Pause' : 'Resume'}`, { method: 'POST' });
        pausedAll.value = st.pausedAll;
        emit('paused', st.pausedAll);
    } catch (e) {
        toast.add({ title: "Couldn't change that", description: api.messageOf(e), color: 'error', icon: 'i-lucide-circle-x' });
    } finally {
        moving.value = undefined;
    }
}

async function setSort(value: QueueSort) {
    moving.value = 'sort';
    try {
        entries.value = await api.call<DownloadQueueEntry[]>(`v2/DownloadQueue/Sort/${value}`, { method: 'POST' });
        sort.value = value;
    } catch (e) {
        toast.add({ title: "Couldn't change the order", description: api.messageOf(e), color: 'error', icon: 'i-lucide-circle-x' });
    } finally {
        moving.value = undefined;
    }
}

async function move(mangaId: string, position: number) {
    moving.value = `${mangaId}:${position}`;
    try {
        entries.value = await api.call<DownloadQueueEntry[]>(`v2/DownloadQueue/${encodeURIComponent(mangaId)}/Move/${position}`, {
            method: 'POST',
        });
        if (sort.value) sort.value = 'Manual'; // moving by hand switches the order to manual
        emit('count', entries.value.length);
    } catch (e) {
        toast.add({
            title: "Couldn't move it",
            description: api.statusOf(e) === 404 ? 'It has finished downloading.' : api.messageOf(e),
            color: 'error',
            icon: 'i-lucide-circle-x',
        });
        load();
    } finally {
        moving.value = undefined;
    }
}
</script>
