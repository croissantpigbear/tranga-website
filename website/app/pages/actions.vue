<template>
    <TrangaPage>
        <template #title>
            <p class="text-2xl font-semibold">Activity</p>
        </template>
        <template #actions>
            <UTooltip text="Reload" :kbds="['meta', 'R']">
                <UButton variant="soft" color="secondary" icon="i-lucide-refresh-ccw" @click="reload">
                    <span class="max-sm:hidden">Reload</span>
                </UButton>
            </UTooltip>
        </template>
        <div class="max-w-7xl mx-auto w-full flex min-md:flex-row flex-col gap-6 pb-8">
            <!-- Sections: a menu on the left that stays in view (wide screens), a row of buttons on phones -->
            <nav
                class="shrink-0 min-md:w-56 self-start z-20 bg-default flex min-md:flex-col max-md:flex-row max-md:flex-wrap gap-1 sticky min-md:top-0 max-md:top-(--ui-header-height) max-md:py-2 max-md:border-b max-md:border-default"
                aria-label="Activity sections">
                <button
                    v-for="t in tabs"
                    :key="t.value"
                    type="button"
                    :aria-current="tab === t.value ? 'page' : undefined"
                    :class="[
                        'flex flex-row items-center gap-2 px-3 py-2 rounded-md text-sm text-left transition-colors',
                        tab === t.value ? 'bg-primary/10 text-primary font-medium' : 'text-muted hover:text-default hover:bg-elevated',
                    ]"
                    @click="tab = t.value">
                    <UIcon :name="t.icon" class="size-4 shrink-0" />
                    <span class="grow">{{ t.label }}</span>
                    <UBadge v-if="t.badge" size="sm" variant="subtle" :color="t.badgeColor ?? 'neutral'">{{ t.badge }}</UBadge>
                </button>
            </nav>
            <div class="grow min-w-0 flex flex-col gap-4">
                <p class="text-sm text-muted">{{ tabs.find((t) => t.value === tab)?.description }}</p>

                <ActivityHistory v-show="tab === 'history'" ref="history" :initial-manga-id="initialMangaId" />
                <ActivityQueue
                    v-show="tab === 'queue'"
                    ref="queue"
                    :active="tab === 'queue'"
                    @count="(n) => (queueCount = n)"
                    @failed="(n) => (failedCount = n)"
                    @paused="(p) => (pausedAll = p)" />
                <ActivityJobs v-show="tab === 'jobs'" ref="jobs" :active="tab === 'jobs'" @count="(n) => (runningCount = n)" />
                <ActivityLogs v-show="tab === 'logs'" ref="logs" :active="tab === 'logs'" @problems="(p) => (problems = p)" />
            </div>
        </div>
    </TrangaPage>
</template>

<script setup lang="ts">
type Tab = 'history' | 'queue' | 'jobs' | 'logs';

const route = useRoute();
const router = useRouter();
const initialMangaId = typeof route.query.mangaId === 'string' ? route.query.mangaId : undefined;

// The page is pre-built with History open: the tab in the address is applied once it's running in the browser
const tabFromRoute = () => (['history', 'queue', 'jobs', 'logs'].includes(route.query.tab as string) ? (route.query.tab as Tab) : 'history');
const tab = ref<Tab>('history');
onMounted(() => {
    tab.value = tabFromRoute();
    watch(tab, (t) => router.replace({ query: { ...route.query, tab: t } }));
});

const runningCount = ref(0);
const queueCount = ref(0);
const failedCount = ref(0);
const pausedAll = ref(false);
const problems = ref<{ warnings: number; errors: number }>();

const tabs = computed(() => [
    {
        value: 'history' as Tab,
        label: 'History',
        icon: 'i-lucide-history',
        description: 'What Tranga has done: downloads, chapter checks, covers, metadata updates and file moves.',
    },
    {
        value: 'queue' as Tab,
        label: 'Download queue',
        icon: 'i-lucide-list-ordered',
        badge: failedCount.value ? `${failedCount.value} failed` : pausedAll.value ? 'Paused' : queueCount.value || undefined,
        badgeColor: failedCount.value ? ('error' as const) : pausedAll.value ? ('warning' as const) : ('primary' as const),
        description:
            'Series waiting to download, one list per website, in download order, with the progress of chapters downloading now. Sort the order, or move a series up to download it sooner. Failed chapters are listed first.',
    },
    {
        value: 'jobs' as Tab,
        label: 'All jobs',
        icon: 'i-lucide-cpu',
        badge: runningCount.value ? `${runningCount.value} running` : undefined,
        badgeColor: 'primary' as const,
        description:
            'Everything Tranga is doing, not just downloads: chapter checks, covers, metadata, file moves and clean-ups. What is running now, what is waiting, and the jobs Tranga runs on a schedule.',
    },
    {
        value: 'logs' as Tab,
        label: 'Logs',
        icon: 'i-lucide-scroll-text',
        badge: problems.value?.errors ? `${problems.value.errors} errors` : problems.value?.warnings ? `${problems.value.warnings} warnings` : undefined,
        badgeColor: problems.value?.errors ? ('error' as const) : ('warning' as const),
        description: "Tranga's own log, live. Use it to see why something failed, e.g. a download that didn't finish.",
    },
]);

type Reloadable = { reload: () => unknown };
const history = ref<Reloadable>();
const queue = ref<Reloadable>();
const jobs = ref<Reloadable>();
const logs = ref<Reloadable>();
const reload = () => ({ history, queue, jobs, logs })[tab.value].value?.reload();
defineShortcuts({ meta_r: { usingInput: true, handler: reload } });

useHead({ title: 'Activity' });
</script>
