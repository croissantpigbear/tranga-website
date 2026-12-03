<template>
    <div class="rounded-lg border border-default bg-elevated/40 p-3 flex flex-col gap-3">
        <div class="grid grid-cols-1 min-sm:grid-cols-2 min-xl:grid-cols-3 min-2xl:grid-cols-4 gap-x-4 gap-y-3">
            <UFormField label="Status" hint="any of">
                <USelectMenu
                    v-model="filter.statuses"
                    :items="statusItems"
                    value-key="value"
                    multiple
                    :search-input="false"
                    placeholder="Any status"
                    icon="i-lucide-activity"
                    class="w-full" />
            </UFormField>
            <UFormField label="Downloading" hint="any of">
                <USelectMenu
                    v-model="filter.downloading"
                    :items="downloadingItems"
                    value-key="value"
                    multiple
                    :search-input="false"
                    placeholder="Downloading or not"
                    icon="i-lucide-cloud-download"
                    class="w-full" />
            </UFormField>
            <UFormField label="Downloading from" hint="any of">
                <USelectMenu
                    v-model="filter.websites"
                    :items="options.websites"
                    multiple
                    placeholder="Any website"
                    icon="i-lucide-globe"
                    class="w-full" />
            </UFormField>
            <UFormField label="Download progress" hint="any of">
                <USelectMenu
                    v-model="filter.progress"
                    :items="progressItems"
                    value-key="value"
                    multiple
                    :search-input="false"
                    placeholder="Any"
                    icon="i-lucide-hard-drive-download"
                    class="w-full" />
            </UFormField>
            <UFormField label="Year started" hint="series without a known year are left out">
                <div class="flex flex-row items-center gap-2">
                    <UInputNumber
                        :model-value="filter.yearFrom ?? undefined"
                        :min="1900"
                        :max="thisYear + 1"
                        :format-options="{ useGrouping: false }"
                        placeholder="From"
                        class="w-full"
                        @update:model-value="(v) => (filter.yearFrom = Number.isFinite(v) ? (v as number) : null)" />
                    <span class="text-muted">–</span>
                    <UInputNumber
                        :model-value="filter.yearTo ?? undefined"
                        :min="1900"
                        :max="thisYear + 1"
                        :format-options="{ useGrouping: false }"
                        placeholder="To"
                        class="w-full"
                        @update:model-value="(v) => (filter.yearTo = Number.isFinite(v) ? (v as number) : null)" />
                </div>
            </UFormField>
            <UFormField label="Last new chapter" hint="any of">
                <USelectMenu
                    v-model="filter.updated"
                    :items="updatedItems"
                    value-key="value"
                    multiple
                    :search-input="false"
                    placeholder="Any time"
                    icon="i-lucide-clock"
                    class="w-full" />
            </UFormField>
            <UFormField label="Type" hint="any of">
                <USelectMenu
                    v-model="filter.types"
                    :items="typeItems"
                    value-key="value"
                    multiple
                    :search-input="false"
                    placeholder="Manga, manhwa, manhua"
                    icon="i-lucide-book-open"
                    class="w-full" />
            </UFormField>
            <UFormField label="Warnings" hint="any of">
                <USelectMenu
                    v-model="filter.translation"
                    :items="translationItems"
                    value-key="value"
                    multiple
                    :search-input="false"
                    placeholder="Any"
                    icon="i-lucide-badge-alert"
                    class="w-full" />
            </UFormField>
            <UFormField label="Age rating" hint="any of">
                <USelectMenu
                    v-model="filter.ratings"
                    :items="ratingItems"
                    value-key="value"
                    multiple
                    :search-input="false"
                    placeholder="Any rating"
                    icon="i-lucide-shield"
                    class="w-full" />
            </UFormField>
            <UFormField label="Genres" hint="must have all">
                <UInputMenu
                    v-model="filter.genres"
                    :items="options.genres"
                    multiple
                    placeholder="Type a genre, e.g. com…"
                    icon="i-lucide-tags"
                    class="w-full" />
            </UFormField>
            <UFormField label="Writer" hint="any of">
                <UInputMenu
                    v-model="filter.writers"
                    :items="options.writers"
                    multiple
                    placeholder="Type a name…"
                    icon="i-lucide-pen-line"
                    class="w-full" />
            </UFormField>
            <UFormField label="Artist" hint="any of">
                <UInputMenu
                    v-model="filter.artists"
                    :items="options.artists"
                    multiple
                    placeholder="Type a name…"
                    icon="i-lucide-palette"
                    class="w-full" />
            </UFormField>
            <UFormField label="Publisher" hint="any of">
                <UInputMenu
                    v-model="filter.publishers"
                    :items="options.publishers"
                    multiple
                    placeholder="Type a publisher…"
                    icon="i-lucide-building-2"
                    class="w-full" />
            </UFormField>
        </div>

        <div class="flex flex-row flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <div v-if="progress.running" class="flex flex-row items-center gap-2 grow min-w-48">
                <UIcon name="i-lucide-loader-circle" class="size-4 animate-spin shrink-0" />
                <span class="shrink-0">Indexing details {{ progress.done }} / {{ progress.total }}</span>
                <div class="h-1.5 grow max-w-64 rounded-full bg-default overflow-hidden">
                    <div class="h-full bg-primary transition-[width]" :style="{ width: `${percent}%` }" />
                </div>
                <span class="max-sm:hidden">— filters cover what's indexed so far</span>
            </div>
            <span v-else-if="progress.total">Details indexed for {{ progress.total }} manga (refreshed weekly)</span>
            <span v-else />
            <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                icon="i-lucide-x"
                :disabled="activeFilterCount(filter) === 0"
                @click="Object.assign(filter, emptyMangaFilter())">
                Clear filters
            </UButton>
        </div>
    </div>
</template>

<script setup lang="ts">
import type {
    DownloadingFilterValue,
    MangaFilter,
    ProgressFilterValue,
    RatingFilterValue,
    TypeFilterValue,
    UpdatedFilterValue,
    WarningFilterValue,
} from '~/utils/mangaFilter';

const filter = defineModel<MangaFilter>({ required: true });
const props = defineProps<{
    options: { writers: string[]; artists: string[]; publishers: string[]; genres: string[]; websites: string[] };
    progress: { total: number; done: number; running: boolean };
}>();

const percent = computed(() => (props.progress.total ? Math.round((props.progress.done / props.progress.total) * 100) : 0));

const statusItems = (['Continuing', 'Completed', 'OnHiatus', 'Cancelled', 'Unreleased'] as const).map((value) => ({
    value,
    label: releaseStatusInfo(value).label,
    icon: releaseStatusInfo(value).icon,
}));

const downloadingItems: { value: DownloadingFilterValue; label: string; icon: string }[] = [
    { value: 'yes', label: 'Downloading', icon: 'i-lucide-cloud-check' },
    { value: 'no', label: 'Not downloading (no website set)', icon: 'i-lucide-cloud-off' },
];

const translationItems: { value: WarningFilterValue; label: string; icon: string }[] = [
    { value: 'dropped', label: 'Translation probably dropped', icon: 'i-lucide-languages' },
    { value: 'licensed', label: 'Officially licensed in English', icon: 'i-lucide-badge-dollar-sign' },
];

const thisYear = new Date().getFullYear();

const progressItems: { value: ProgressFilterValue; label: string; icon: string }[] = [
    { value: 'complete', label: 'Everything downloaded', icon: 'i-lucide-circle-check' },
    { value: 'waiting', label: 'Chapters waiting', icon: 'i-lucide-hourglass' },
    { value: 'none', label: 'Nothing downloaded yet', icon: 'i-lucide-circle-dashed' },
];

const updatedItems: { value: UpdatedFilterValue; label: string }[] = [
    { value: 'week', label: 'In the last 7 days' },
    { value: 'month', label: 'In the last 30 days' },
    { value: 'stale', label: 'Not for 6 months or more' },
];

const typeItems: { value: TypeFilterValue; label: string }[] = [
    { value: 'manga', label: 'Manga (Japanese)' },
    { value: 'manhwa', label: 'Manhwa (Korean)' },
    { value: 'manhua', label: 'Manhua (Chinese)' },
    { value: 'other', label: 'Other / unknown' },
];

const ratingItems: { value: RatingFilterValue; label: string }[] = [
    { value: 'safe', label: 'Safe' },
    { value: 'suggestive', label: 'Suggestive' },
    { value: 'erotica', label: 'Erotica (18+)' },
    { value: 'pornographic', label: 'Explicit (18+)' },
    { value: 'unknown', label: 'Unknown' },
];
</script>
