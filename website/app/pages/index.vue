<template>
    <!-- The loading screen only the first time: coming back, the list shows at once and is refreshed in the background -->
    <LoadingPage :loading="status === 'pending' && !manga">
        <div
            ref="toolbar"
            class="sticky top-(--ui-header-height) z-20 flex flex-row flex-wrap justify-between items-center gap-2 min-md:mx-4 max-md:mx-0 mt-2 py-2 bg-default/90 backdrop-blur">
            <div v-if="!selecting" class="flex flex-row flex-wrap items-center gap-3 grow min-w-0">
                <USelect
                    v-if="showLibraryPicker"
                    v-model="libraryFilter"
                    :items="libraryItems"
                    value-key="value"
                    icon="i-lucide-library-big"
                    size="sm"
                    class="w-56"
                    aria-label="Library" />
                <UInput
                    v-model="search"
                    icon="i-lucide-search"
                    placeholder="Search titles…"
                    size="sm"
                    class="w-full max-w-72"
                    :disabled="!manga?.length"
                    @keydown.esc="search = ''">
                    <template v-if="search" #trailing>
                        <UButton size="xs" variant="link" color="neutral" icon="i-lucide-x" aria-label="Clear search" @click="search = ''" />
                    </template>
                </UInput>
                <p class="text-muted text-sm shrink-0">
                    <template v-if="filtering">{{ sortedManga.length }} of {{ libraryManga.length }} manga</template>
                    <template v-else>{{ libraryManga.length }} manga</template>
                </p>
            </div>
            <div v-else class="flex flex-row items-center gap-2">
                <p class="text-sm font-medium">{{ selected.length }} selected</p>
                <UButton size="sm" variant="ghost" color="neutral" @click="toggleAll">
                    {{ allSelected ? 'Select none' : 'Select all' }}
                </UButton>
            </div>
            <div class="flex flex-row items-center gap-2">
                <UButton
                    size="sm"
                    :variant="filterOpen || filterCount ? 'soft' : 'outline'"
                    :color="filterCount ? 'primary' : 'neutral'"
                    icon="i-lucide-filter"
                    :disabled="!manga?.length"
                    @click="filterOpen = !filterOpen">
                    Filter<span v-if="filterCount"> ({{ filterCount }})</span>
                </UButton>
                <template v-if="selecting">
                    <UButton
                        size="sm"
                        color="secondary"
                        variant="soft"
                        icon="i-lucide-refresh-cw"
                        :disabled="selected.length === 0"
                        :loading="bulkRefreshing"
                        @click="refreshSelected">
                        Refresh
                    </UButton>
                    <UDropdownMenu v-if="libraries?.length" :items="moveItems" :disabled="selected.length === 0">
                        <UButton size="sm" color="secondary" variant="soft" icon="i-lucide-folder-input" :disabled="selected.length === 0">
                            Move to library
                        </UButton>
                    </UDropdownMenu>
                    <UButton size="sm" color="error" icon="i-lucide-trash-2" :disabled="selected.length === 0" @click="confirmOpen = true">
                        Delete
                    </UButton>
                    <UButton size="sm" variant="outline" color="neutral" @click="exitSelect">Cancel</UButton>
                </template>
                <UButton
                    v-else
                    size="sm"
                    variant="outline"
                    color="neutral"
                    icon="i-lucide-list-checks"
                    :disabled="!manga?.length"
                    @click="selecting = true">
                    Select
                </UButton>
                <MangaViewToggle />
            </div>
        </div>
        <MangaFilterPanel
            v-if="filterOpen"
            v-model="filter"
            :options="{ ...libraryIndex.options.value, websites: downloadWebsites }"
            :progress="libraryIndex.progress"
            class="min-md:mx-4 max-md:mx-0 mt-1 mb-2 mr-7" />
        <div v-if="!filtering && manga?.length && libraryManga.length === 0" class="flex flex-col items-center gap-2 py-16 text-muted text-sm">
            <UIcon name="i-lucide-library-big" class="size-8 text-dimmed" />
            <p>No series in this library yet.</p>
            <UButton size="sm" variant="outline" color="neutral" @click="libraryFilter = 'all'">Show all libraries</UButton>
        </div>
        <div v-if="filtering && sortedManga.length === 0" class="flex flex-col items-center gap-2 py-16 text-muted text-sm">
            <UIcon name="i-lucide-filter-x" class="size-8 text-dimmed" />
            <p v-if="searching && !filterCount">No titles match “{{ search.trim() }}”.</p>
            <p v-else>No manga match {{ searching ? 'this search and these filters' : 'these filters' }}.</p>
            <p v-if="filterCount && libraryIndex.progress.running" class="text-xs">Still indexing details — more may appear.</p>
            <div class="flex flex-row gap-2">
                <UButton v-if="searching" size="sm" variant="outline" color="neutral" @click="search = ''">Clear search</UButton>
                <UButton v-if="filterCount" size="sm" variant="outline" color="neutral" @click="Object.assign(filter, emptyMangaFilter())"
                    >Clear filters</UButton
                >
            </div>
        </div>
        <MangaCardList
            v-model:selected="selected"
            :manga="sortedManga"
            :selectable="selecting"
            alpha-anchors
            class="min-md:mx-4 max-md:mx-0 mt-2 pr-7"
            @click="(m) => navigateTo(`/manga/${m.key}`)" />
        <AlphabetNav v-if="sortedManga.length" :letters="letters" @jump="jumpToLetter" />
        <MangaDeleteModal v-model:open="confirmOpen" :manga="selectedManga" @deleted="onDeleted" />
        <ConfirmDialog
            v-model:open="moveOpen"
            :title="`Move ${selected.length} ${selected.length === 1 ? 'series' : 'series'} to ${moveTarget?.libraryName ?? ''}`"
            confirm-label="Move"
            icon="i-lucide-folder-input"
            color="primary"
            :action="moveSelected">
            <p>
                Each series' folder, with its downloaded chapters and cover, is moved into
                <span class="font-medium">{{ moveTarget?.basePath }}</span>, and new chapters download there.
            </p>
            <p class="text-muted">
                Series already in that library are left as they are. Moving many large series can take a while; it happens in the
                background (Activity → All jobs). Afterwards, rescan the libraries in Kavita or Komga if they don't update by themselves.
            </p>
        </ConfirmDialog>
    </LoadingPage>
</template>

<script setup lang="ts">
import type { AlphaLetter } from '~/utils/alphaIndex';
import type { MangaFilter } from '~/utils/mangaFilter';

const { data: fetchedManga, refresh, status } = await useApi('/v2/Manga', { key: FetchKeys.Manga.All, lazy: true, server: false });
onMounted(() => refresh());
// Nuxt forgets fetched data when the page is left; a copy is kept so coming back shows the list at once
const keptManga = useState<typeof fetchedManga.value>('home-manga-list', () => undefined);
watch(fetchedManga, (m) => {
    if (m) keptManga.value = m;
});
const manga = computed(() => fetchedManga.value ?? keptManga.value);

// Coming back from a series page: scroll to where you were. On wide screens the page scrolls inside its own area,
// on phones the whole window scrolls.
const toolbar = ref<HTMLElement>();
const savedScroll = useState('home-scroll', () => 0);
function scroller(): HTMLElement | null {
    let el = toolbar.value?.parentElement ?? null;
    while (el && !['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) el = el.parentElement;
    return el && el.scrollHeight > el.clientHeight ? el : null;
}
onBeforeRouteLeave(() => {
    savedScroll.value = scroller()?.scrollTop ?? window.scrollY;
});
async function restoreScroll() {
    if (!savedScroll.value) return;
    const top = savedScroll.value;
    // Wait for the list (and its height) to be there
    for (let i = 0; i < 20 && !toolbar.value; i++) await new Promise((r) => setTimeout(r, 50));
    await nextTick();
    const el = scroller();
    if (el) el.scrollTop = top;
    else window.scrollTo({ top });
}
onMounted(() => {
    if (manga.value) restoreScroll();
    else {
        const stop = watch(manga, (m) => {
            if (m) {
                stop();
                restoreScroll();
            }
        });
    }
});

// Filters (kept while navigating within this visit). Status works instantly; the rest uses the library index.
const filter = useState<MangaFilter>('manga-filter', emptyMangaFilter);
const filterOpen = useState('manga-filter-open', () => false);
const filterCount = computed(() => activeFilterCount(filter.value));
// Title search (kept while navigating within this visit)
const search = useState('manga-search', () => '');
const searching = computed(() => searchText(search.value).length > 0);
// Alternative titles, loaded the first time the search is used ("Rent-A-Girlfriend" finds "Kanojo, Okarishimasu")
const altTitles = useState<Record<string, string[]>>('manga-alt-titles', () => ({}));
let altTitlesFor = -1; // number of series the alt titles were loaded for
const trangaApi = useTrangaApi();
async function loadAltTitles() {
    const count = manga.value?.length ?? 0;
    if (!searching.value || altTitlesFor === count) return;
    altTitlesFor = count;
    try {
        altTitles.value = await trangaApi.call<Record<string, string[]>>('v2/Manga/AltTitles');
    } catch {
        altTitlesFor = -1; // older API, or offline: main titles only
    }
}
// Loaded when the search is first used, and again when series were added or removed
watch([searching, () => manga.value?.length], loadAltTitles, { immediate: true });
const filtering = computed(() => filterCount.value > 0 || searching.value);
const libraryIndex = useLibraryIndex();
const translationWatch = useTranslationWatch();
const licenseWatch = useLicenseWatch();
// Year, type, chapter counts, last new chapter: loaded once the filters are opened, refreshed with the list
const filterFacts = useFilterFacts();
watch(
    [() => filterOpen.value || filterNeedsFacts(filter.value), manga],
    ([needed]) => {
        if (needed) filterFacts.load(true);
    },
    { immediate: true }
);
// Websites series are downloading from (for the "Downloading from" filter)
const downloadWebsites = computed(() =>
    [...new Set((manga.value ?? []).flatMap((m) => (m.mangaConnectorIds ?? []).filter((id) => id.useForDownload).map((id) => id.mangaConnectorName)))].sort(
        (a, b) => a.localeCompare(b)
    )
);

// Links like /?translation=dropped (from Settings) open with that filter
const route = useRoute();
onMounted(() => {
    if (route.query.translation === 'dropped') {
        filter.value = { ...emptyMangaFilter(), translation: ['dropped'] };
        filterOpen.value = true;
    }
});

// Index details in the background once filters have been used in this browser (and after that, for new manga)
watch(
    [manga, filterOpen],
    ([list, open]) => {
        if (list?.length && (open || libraryIndex.isEnabled())) libraryIndex.build(list);
    },
    { immediate: true }
);

// Library picker: one download folder at a time, all of them, or series without one (remembered in this browser)
const { data: libraries } = useApi('/v2/FileLibrary', { key: FetchKeys.FileLibraries, server: false });
const LIBRARY_KEY = 'tranga-home-library';
const libraryFilter = useState<string>('home-library', () => 'all');
// The page is pre-built, so the saved choice is read once it runs in the browser
onMounted(() => {
    try {
        const saved = localStorage.getItem(LIBRARY_KEY);
        if (saved) libraryFilter.value = saved;
    } catch {
        /* storage blocked */
    }
    watch(libraryFilter, (v) => {
        try {
            localStorage.setItem(LIBRARY_KEY, v);
        } catch {
            /* storage blocked */
        }
    });
});
// A library that was removed: back to all
watch([libraries, libraryFilter], ([libs, v]) => {
    if (libs && v !== 'all' && v !== 'none' && !libs.some((l) => l.key === v)) libraryFilter.value = 'all';
});
const withoutLibrary = computed(() => (manga.value ?? []).filter((m) => !m.libraryId).length);
const showLibraryPicker = computed(() => (libraries.value?.length ?? 0) > 1 || ((libraries.value?.length ?? 0) > 0 && withoutLibrary.value > 0));
const libraryItems = computed(() => {
    const count = (key: string) => (manga.value ?? []).filter((m) => m.libraryId === key).length;
    return [
        { value: 'all', label: `All libraries (${manga.value?.length ?? 0})` },
        ...(libraries.value ?? [])
            .map((l) => ({ value: l.key, label: `${l.libraryName} (${count(l.key)})` }))
            .sort((a, b) => a.label.localeCompare(b.label)),
        ...(withoutLibrary.value ? [{ value: 'none', label: `No library (${withoutLibrary.value})` }] : []),
    ];
});
const libraryManga = computed(() => {
    const all = manga.value ?? [];
    if (!showLibraryPicker.value || libraryFilter.value === 'all') return all;
    if (libraryFilter.value === 'none') return all.filter((m) => !m.libraryId);
    return all.filter((m) => m.libraryId === libraryFilter.value);
});

const filteredManga = computed(() =>
    filtering.value
        ? libraryManga.value.filter(
              (m) =>
                  (titleMatchesSearch(m.name, search.value) ||
                      (altTitles.value[m.key] ?? []).some((t) => titleMatchesSearch(t, search.value))) &&
                  (filterCount.value === 0 ||
                      mangaMatchesFilter(m, libraryIndex.facets.get(m.key), filter.value, {
                          translationDropped: translationWatch.dropped.value.has(m.key),
                          licensed: !!licenseWatch.byManga.value.get(m.key)?.officialUrl,
                          facts: filterFacts.facts.value?.[m.key],
                      }))
          )
        : libraryManga.value
);

// A–Z order, with a jump bar on the right
const sortedManga = computed(() => [...filteredManga.value].sort(compareByTitle));
const letters = computed(() => new Set(sortedManga.value.map((m) => alphaLetterOf(m.name))));
function jumpToLetter(letter: AlphaLetter) {
    document.getElementById(alphaAnchorId(letter))?.scrollIntoView({ block: 'start' });
}

// Multi-select (for bulk delete)
const selecting = ref(false);
const selected = ref<string[]>([]);
const confirmOpen = ref(false);

const selectedManga = computed(() => {
    const keys = new Set(selected.value);
    return (manga.value ?? []).filter((m) => keys.has(m.key));
});
// "Select all" means all manga currently shown (i.e. matching the filters)
const allSelected = computed(
    () => sortedManga.value.length > 0 && sortedManga.value.every((m) => selected.value.includes(m.key))
);

function toggleAll() {
    selected.value = allSelected.value ? [] : sortedManga.value.map((m) => m.key);
}
function exitSelect() {
    selecting.value = false;
    selected.value = [];
}
// Move the selected series to another library
type FileLibrary = NonNullable<typeof libraries.value>[number];
const moveOpen = ref(false);
const moveTarget = ref<FileLibrary>();
const moveItems = computed(() =>
    (libraries.value ?? []).map((l) => ({
        label: `${l.libraryName}`,
        icon: 'i-lucide-folder',
        onSelect: () => {
            moveTarget.value = l;
            moveOpen.value = true;
        },
    }))
);
const toast = useToast();
async function moveSelected() {
    const target = moveTarget.value;
    if (!target) return;
    const byKey = new Map((manga.value ?? []).map((m) => [m.key, m]));
    const ids = selected.value.filter((k) => byKey.get(k)?.libraryId !== target.key);
    let moved = 0;
    const failed: string[] = [];
    for (const id of ids) {
        try {
            await trangaApi.call(`v2/Manga/${encodeURIComponent(id)}/ChangeLibrary/${encodeURIComponent(target.key)}`, { method: 'POST' });
            moved++;
        } catch {
            failed.push(byKey.get(id)?.name ?? id);
        }
    }
    toast.add({
        title: `Moved ${moved} ${moved === 1 ? 'series' : 'series'} to ${target.libraryName}`,
        description: failed.length
            ? `Couldn't move: ${failed.slice(0, 5).join(', ')}${failed.length > 5 ? ` and ${failed.length - 5} more` : ''}.`
            : 'The folders are moved in the background.',
        color: failed.length ? 'warning' : 'success',
        icon: 'i-lucide-folder-input',
    });
    await refresh();
    exitSelect();
}

const { refreshManga } = useMangaRefresh();
const bulkRefreshing = ref(false);
async function refreshSelected() {
    bulkRefreshing.value = true;
    try {
        await refreshManga(selectedManga.value);
    } finally {
        bulkRefreshing.value = false;
    }
}

function onDeleted(keys: string[]) {
    const gone = new Set(keys);
    selected.value = selected.value.filter((k) => !gone.has(k));
    if (selected.value.length === 0) selecting.value = false;
}

// Esc leaves select mode (unless the confirm dialog is open)
function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && selecting.value && !confirmOpen.value) exitSelect();
}
onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

useHead({ title: 'Tranga' });
</script>
