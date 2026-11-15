<template>
    <TrangaPage>
        <template #title>
            <p class="text-2xl font-semibold max-sm:text-xl">Add from a list</p>
        </template>
        <div class="flex flex-col gap-4 pb-10 max-w-5xl mx-auto w-full">
            <UAlert
                v-if="unsupported"
                color="warning"
                variant="subtle"
                icon="i-lucide-triangle-alert"
                title="Your Tranga API doesn't have list import yet"
                description="Update the tranga-api container to the latest image." />

            <!-- Running or finished import -->
            <UCard v-if="status">
                <template #header>
                    <div class="flex flex-row flex-wrap items-center gap-2">
                        <p class="font-semibold grow">
                            {{ status.running ? 'Importing…' : status.cancelled ? 'Import stopped' : 'Import finished' }}
                        </p>
                        <UButton v-if="status.running" size="sm" color="warning" variant="soft" icon="i-lucide-square" loading-auto @click="stop">
                            Stop
                        </UButton>
                        <UButton v-else size="sm" variant="soft" icon="i-lucide-list-plus" @click="startOver">Import another list</UButton>
                    </div>
                </template>
                <div class="flex flex-col gap-3">
                    <UProgress :model-value="status.done" :max="Math.max(1, status.total)" :animation="status.running ? 'carousel' : undefined" />
                    <p class="text-sm text-muted">
                        {{ status.done }} of {{ status.total }} rows
                        <template v-if="status.running && status.current"> · now: <span class="font-mono break-all">{{ status.current }}</span></template>
                        <template v-if="status.running"> · it adds about one series a second; you can leave this page</template>
                    </p>
                    <div class="flex flex-row flex-wrap gap-1.5">
                        <UButton
                            v-for="s in statusTabs"
                            :key="s.value"
                            size="xs"
                            :variant="filter === s.value ? 'solid' : 'soft'"
                            :color="s.color"
                            @click="filter = s.value">
                            {{ s.label }} {{ countOf(s.value) }}
                        </UButton>
                    </div>
                    <ul class="flex flex-col divide-y divide-default rounded-md border border-default text-sm">
                        <li v-for="r in filteredResults" :key="r.line" class="flex flex-row items-start gap-2 px-2 py-1.5 min-w-0">
                            <UIcon :name="iconOf(r.status)" :class="['size-4 shrink-0 mt-0.5', colourOf(r.status)]" />
                            <span class="text-dimmed tabular-nums shrink-0 w-10">{{ r.line }}</span>
                            <span class="grow min-w-0">
                                <NuxtLink v-if="r.mangaId" :to="`/manga/${r.mangaId}?return=/import-list`" class="font-medium hover:underline">
                                    {{ r.mangaName }}
                                </NuxtLink>
                                <span v-else class="font-mono text-xs break-all">{{ r.input }}</span>
                                <span class="block text-xs text-muted">{{ r.message }}</span>
                            </span>
                        </li>
                        <li v-if="!filteredResults.length" class="px-2 py-3 text-sm text-muted">Nothing here yet.</li>
                    </ul>
                    <UButton
                        v-if="!status.running && notImported.length"
                        size="sm"
                        variant="outline"
                        color="neutral"
                        icon="i-lucide-download"
                        class="self-start"
                        @click="downloadNotImported">
                        Download the {{ notImported.length }} rows that weren't added (to fix and try again)
                    </UButton>
                </div>
            </UCard>

            <!-- Choose a list -->
            <template v-if="!status || !status.running">
                <UCard v-if="!status">
                    <div class="flex flex-col gap-3">
                        <p class="text-sm">
                            Add many series at once. Use a list exported from Tranga (Settings → Maintenance → Export series list), or make your
                            own in any spreadsheet and save it as <b>CSV</b>. The simplest list is just links, one per line.
                        </p>
                        <div class="flex flex-row flex-wrap gap-2">
                            <UButton icon="i-lucide-file-up" @click="fileInput?.click()">Choose a CSV file…</UButton>
                            <UButton variant="soft" color="neutral" icon="i-lucide-clipboard-paste" @click="pasting = !pasting">
                                {{ pasting ? 'Hide' : 'Paste a list instead' }}
                            </UButton>
                            <input ref="fileInput" type="file" accept=".csv,.txt,text/csv,text/plain" class="hidden" @change="pickFile" />
                        </div>
                        <div v-if="pasting" class="flex flex-col gap-2">
                            <UTextarea
                                v-model="pasted"
                                :rows="6"
                                class="w-full font-mono"
                                placeholder="https://mangadex.org/title/…
https://mangafire.to/manga/…
or one title per line" />
                            <UButton size="sm" class="self-start" :disabled="!pasted.trim()" loading-auto @click="preview(pasted)">Read list</UButton>
                        </div>

                        <UCollapsible>
                            <UButton variant="link" color="neutral" size="sm" icon="i-lucide-info" class="px-0">What can the list contain?</UButton>
                            <template #content>
                                <div class="text-sm flex flex-col gap-2 pt-2">
                                    <p>
                                        A first row with column names, in any order. Only <code>url</code> <i>or</i> <code>name</code> is needed; other
                                        columns are optional and anything else is ignored.
                                    </p>
                                    <table class="text-xs w-full">
                                        <tbody class="[&_td]:py-1 [&_td]:pr-3 [&_td]:align-top">
                                            <tr><td><code>url</code></td><td>Link to the series on a website (best: always finds the right series)</td></tr>
                                            <tr><td><code>name</code></td><td>Title. Without a link Tranga searches for it and only adds an exact title match.</td></tr>
                                            <tr><td><code>website</code></td><td>Website to search on, when there's no link (e.g. MangaDex)</td></tr>
                                            <tr><td><code>library</code></td><td>Library name; empty uses the one chosen below</td></tr>
                                            <tr><td><code>start_from_chapter</code></td><td>Skip the chapters before this one</td></tr>
                                            <tr><td><code>downloading</code></td><td><code>yes</code> (default) or <code>no</code> to add without downloading</td></tr>
                                            <tr><td><code>preferred_website</code></td><td><code>yes</code> on the row of the website to prefer</td></tr>
                                        </tbody>
                                    </table>
                                    <p>Rows with the same title are one series from several websites. Series already in Tranga are left as they are.</p>
                                    <p class="font-mono text-xs bg-elevated rounded p-2 whitespace-pre">name,url,start_from_chapter
Chainsaw Man,https://mangadex.org/title/a77742b1-befd-49a4-bff5-1ad4e6b0ef7b,
Kaiju No. 8,,12</p>
                                </div>
                            </template>
                        </UCollapsible>
                    </div>
                </UCard>

                <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-circle-x" :title="error" />

                <!-- Preview -->
                <UCard v-if="rows.length">
                    <template #header>
                        <p class="font-semibold">{{ fileName || 'Your list' }}</p>
                        <p class="text-sm text-muted">
                            {{ series }} {{ series === 1 ? 'series' : 'series' }} in {{ rows.length }} {{ rows.length === 1 ? 'row' : 'rows' }}
                            <template v-if="problems"> · <span class="text-warning">{{ problems }} can't be used</span></template>
                        </p>
                    </template>
                    <div class="flex flex-col gap-3">
                        <div class="overflow-x-auto rounded-md border border-default">
                            <table class="text-xs w-full">
                                <thead class="bg-elevated text-left">
                                    <tr class="[&_th]:px-2 [&_th]:py-1.5">
                                        <th>Line</th><th>Title / link</th><th>Website</th><th>Library</th><th>Start</th><th>Download</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-default">
                                    <tr v-for="r in rows.slice(0, shownRows)" :key="r.line" :class="['[&_td]:px-2 [&_td]:py-1 align-top', r.problem ? 'text-error' : '']">
                                        <td class="tabular-nums text-dimmed">{{ r.line }}</td>
                                        <td class="min-w-48">
                                            <span v-if="r.name" class="block">{{ r.name }}</span>
                                            <span v-if="r.url" class="block font-mono break-all text-muted">{{ r.url }}</span>
                                            <span v-if="r.problem" class="block">{{ r.problem }}</span>
                                        </td>
                                        <td>{{ r.website ?? (r.url ? '(from link)' : 'any') }}</td>
                                        <td>{{ r.library ?? '–' }}</td>
                                        <td>{{ r.startFrom ?? '' }}</td>
                                        <td>{{ r.download ? 'yes' : 'no' }}{{ r.preferred ? ' ★' : '' }}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <UButton v-if="rows.length > shownRows" size="xs" variant="link" color="neutral" class="self-start" @click="shownRows += 100">
                            Show more ({{ rows.length - shownRows }} more)
                        </UButton>
                        <UFormField label="Library for rows that don't name one">
                            <USelectMenu v-model="libraryId" :items="libraryItems" value-key="value" class="w-full max-w-md" icon="i-lucide-library-big" />
                        </UFormField>
                        <div class="flex flex-row flex-wrap items-center gap-2">
                            <UButton icon="i-lucide-list-plus" :disabled="series === 0 || !libraryId" loading-auto @click="start">
                                Import {{ series }} {{ series === 1 ? 'series' : 'series' }}
                            </UButton>
                            <UButton variant="ghost" color="neutral" @click="clear">Cancel</UButton>
                        </div>
                        <p class="text-xs text-muted">
                            Tranga adds them one by one in the background (about one a second), then downloads them in the queue order as usual.
                        </p>
                    </div>
                </UCard>
            </template>
        </div>
    </TrangaPage>
</template>

<script setup lang="ts">
interface PreviewRow {
    line: number;
    name?: string | null;
    url?: string | null;
    website?: string | null;
    library?: string | null;
    startFrom?: number | null;
    download: boolean;
    preferred: boolean;
    problem?: string | null;
}
interface RowResult {
    line: number;
    input: string;
    status: string;
    message: string;
    mangaId?: string | null;
    mangaName?: string | null;
}
interface ImportStatus {
    running: boolean;
    cancelled: boolean;
    total: number;
    done: number;
    current?: string | null;
    results: RowResult[];
}

const api = useTrangaApi();
const { data: libraries } = useApi('/v2/FileLibrary', { key: FetchKeys.FileLibraries, server: false });
const libraryItems = computed(() => (libraries.value ?? []).map((l) => ({ value: l.key, label: `${l.libraryName} (${l.basePath})` })));
const libraryId = ref<string>();
watch(
    libraries,
    (libs) => {
        if (!libraryId.value && libs?.length) libraryId.value = libs[0]!.key;
    },
    { immediate: true }
);

const fileInput = ref<HTMLInputElement>();
const pasting = ref(false);
const pasted = ref('');
const fileName = ref('');
const csvText = ref('');
const rows = ref<PreviewRow[]>([]);
const series = ref(0);
const shownRows = ref(100);
const error = ref('');
const unsupported = ref(false);
const problems = computed(() => rows.value.filter((r) => r.problem).length);

async function pickFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    fileName.value = file.name;
    await preview(await file.text());
}

async function preview(text: string) {
    error.value = '';
    try {
        const p = await api.call<{ rows: PreviewRow[]; series: number }>('v2/SeriesList/Import/Preview', { method: 'POST', body: { csv: text } });
        csvText.value = text;
        rows.value = p.rows;
        series.value = p.series;
        shownRows.value = 100;
        if (!fileName.value) fileName.value = 'Pasted list';
    } catch (e) {
        const s = api.statusOf(e);
        if (s === 404 || s === 405) unsupported.value = true;
        else error.value = api.messageOf(e);
    }
}

function clear() {
    rows.value = [];
    csvText.value = '';
    fileName.value = '';
    pasted.value = '';
}

// Import progress
const status = ref<ImportStatus | null>(null);
let timer: ReturnType<typeof setInterval> | undefined;
async function poll() {
    try {
        const s = await api.call<ImportStatus | null>('v2/SeriesList/Import');
        status.value = s && typeof s === 'object' ? s : null;
    } catch {
        /* keep the last status */
    }
    if (!status.value?.running && timer) {
        clearInterval(timer);
        timer = undefined;
        refreshNuxtData(FetchKeys.Manga.All);
    }
}
function follow() {
    if (!timer) timer = setInterval(poll, 2000);
}
onMounted(async () => {
    await poll();
    if (status.value?.running) follow();
});
onBeforeUnmount(() => timer && clearInterval(timer));

async function start() {
    error.value = '';
    try {
        status.value = await api.call<ImportStatus>('v2/SeriesList/Import', {
            method: 'POST',
            body: { csv: csvText.value, libraryId: libraryId.value },
        });
        follow();
    } catch (e) {
        error.value = api.messageOf(e);
    }
}
async function stop() {
    await api.call('v2/SeriesList/Import/Stop', { method: 'POST' }).catch(() => {});
    await poll();
}
function startOver() {
    status.value = null;
    clear();
}

// Results
const statusTabs = [
    { value: 'all', label: 'All', color: 'neutral' as const },
    { value: 'added', label: 'Added', color: 'success' as const },
    { value: 'exists', label: 'Already in Tranga', color: 'neutral' as const },
    { value: 'problem', label: 'Not added', color: 'warning' as const },
];
const filter = ref('all');
const isProblem = (s: string) => !['added', 'website-added', 'exists'].includes(s);
const countOf = (f: string) => (status.value?.results ?? []).filter((r) => matches(r, f)).length;
function matches(r: RowResult, f: string) {
    if (f === 'all') return true;
    if (f === 'added') return r.status === 'added' || r.status === 'website-added';
    if (f === 'problem') return isProblem(r.status);
    return r.status === f;
}
const filteredResults = computed(() => (status.value?.results ?? []).filter((r) => matches(r, filter.value)));
const iconOf = (s: string) =>
    ({ added: 'i-lucide-circle-check', 'website-added': 'i-lucide-link', exists: 'i-lucide-circle-dot', skipped: 'i-lucide-circle-slash' })[s] ??
    'i-lucide-circle-alert';
const colourOf = (s: string) =>
    ({ added: 'text-success', 'website-added': 'text-success', exists: 'text-dimmed', skipped: 'text-dimmed' })[s] ?? 'text-warning';

// Rows that weren't added, as a CSV to fix and import again
const notImported = computed(() => (status.value?.results ?? []).filter((r) => isProblem(r.status)));
function downloadNotImported() {
    const q = (s: string) => (/[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    // Columns Tranga reads back: fix the rows (e.g. add a link) and import this file again
    const lines = [
        'name,url,problem',
        ...notImported.value.map((r) => {
            const isLink = /^https?:\/\//i.test(r.input);
            return [isLink ? '' : r.input.replace(/ \([^)]*\)$/, ''), isLink ? r.input : '', r.message].map(q).join(',');
        }),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tranga-not-imported.csv';
    a.click();
    URL.revokeObjectURL(a.href);
}

useHead({ title: 'Add from a list' });
</script>
