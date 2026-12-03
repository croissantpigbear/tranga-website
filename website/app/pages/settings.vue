<template>
    <TrangaPage>
        <div class="max-w-6xl mx-auto w-full flex min-md:flex-row flex-col gap-6 pb-8">
            <!-- Sections: a menu on the left that stays in view (wide screens), a row of buttons on phones -->
            <nav
                ref="menu"
                class="shrink-0 min-md:w-52 min-md:self-start max-md:w-full max-md:min-w-0 z-20 bg-default flex min-md:flex-col max-md:flex-row max-md:overflow-x-auto max-md:whitespace-nowrap gap-1 sticky min-md:top-0 max-md:top-(--ui-header-height) max-md:py-2 max-md:border-b max-md:border-default"
                aria-label="Settings sections">
                <button
                    v-for="sec in sections"
                    :key="sec.id"
                    type="button"
                    :aria-current="current === sec.id ? 'true' : undefined"
                    :class="[
                        'flex flex-row items-center gap-2 px-3 py-1.5 rounded-md text-sm text-left transition-colors',
                        current === sec.id ? 'bg-primary/10 text-primary font-medium' : 'text-muted hover:text-default hover:bg-elevated',
                    ]"
                    :data-section="sec.id"
                    class="shrink-0"
                    @click="jump(sec.id)">
                    <UIcon :name="sec.icon" class="size-4 shrink-0" />
                    {{ sec.label }}
                </button>
            </nav>
            <div class="grow min-w-0 max-w-4xl flex flex-col gap-4">
            <div class="flex flex-col gap-2">
                <h1 class="text-3xl font-bold">Settings</h1>
                <div v-if="settingsStatus === 'error'" class="text-sm">
                    <p class="text-warning">Unable to connect to the Tranga API.</p>
                    <p class="text-muted">NUXT_PUBLIC_OPEN_FETCH_API_BASE_URL: {{ $config.public.openFetch.api.baseURL }}</p>
                </div>
            </div>

            <SettingsLibraries id="libraries" :settings="settings" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" @add-library="addLibraryModal.open()" @connect="onConnect" />
            <SettingsDownloads id="downloads" :settings="settings" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsPerformance id="performance" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsSchedules id="schedules" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsFmd id="fmd" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsNaming id="naming" :settings="settings" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsAppearance id="appearance" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsComicInfo id="metadata" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsNetwork id="network" :settings="settings" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsLogin id="login" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsNotifications id="notifications" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" @add="onAddNotification" />
            <SettingsMaintenance id="maintenance" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            <SettingsStats id="stats" class="scroll-mt-4 max-md:scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />
            </div>
        </div>
    </TrangaPage>
</template>

<script setup lang="ts">
import {
    LazyAddLibraryModal,
    LazyGenericNotificationConnectorModal,
    LazyGotifyModal,
    LazyKavitaModal,
    LazyKomgaModal,
    LazyNtfyModal,
    LazyPushoverModal,
} from '#components';
const overlay = useOverlay();

const addLibraryModal = overlay.create(LazyAddLibraryModal);
const komgaModal = overlay.create(LazyKomgaModal);
const kavitaModal = overlay.create(LazyKavitaModal);
const addGotifyModal = overlay.create(LazyGotifyModal);
const addNtfyModal = overlay.create(LazyNtfyModal);
const addPushoverModal = overlay.create(LazyPushoverModal);
const addGenericConnectorModal = overlay.create(LazyGenericNotificationConnectorModal);

const onConnect = (type: 'Komga' | 'Kavita') => (type === 'Komga' ? komgaModal.open() : kavitaModal.open());
const onAddNotification = (type: 'Gotify' | 'Ntfy' | 'Pushover' | 'Generic') =>
    ({ Gotify: addGotifyModal, Ntfy: addNtfyModal, Pushover: addPushoverModal, Generic: addGenericConnectorModal })[type].open();

const { data: settings, status: settingsStatus } = useApi('/v2/Settings', { key: FetchKeys.Settings.All, server: false });

const sections = [
    { id: 'libraries', label: 'Libraries', icon: 'i-lucide-library-big' },
    { id: 'downloads', label: 'Downloads', icon: 'i-lucide-download' },
    { id: 'performance', label: 'Performance', icon: 'i-lucide-gauge' },
    { id: 'schedules', label: 'Schedules', icon: 'i-lucide-calendar-clock' },
    { id: 'fmd', label: 'More websites', icon: 'i-lucide-puzzle' },
    { id: 'naming', label: 'Naming', icon: 'i-lucide-text-cursor-input' },
    { id: 'appearance', label: 'Appearance', icon: 'i-lucide-palette' },
    { id: 'metadata', label: 'Reader metadata', icon: 'i-lucide-file-code-2' },
    { id: 'network', label: 'Network', icon: 'i-lucide-globe' },
    { id: 'login', label: 'Login', icon: 'i-lucide-lock' },
    { id: 'notifications', label: 'Notifications', icon: 'i-lucide-bell' },
    { id: 'maintenance', label: 'Maintenance', icon: 'i-lucide-wrench' },
    { id: 'stats', label: 'Stats', icon: 'i-lucide-chart-no-axes-column' },
];
// The section in view is highlighted in the menu
const current = ref(sections[0]!.id);
const menu = ref<HTMLElement>();
let scroller: HTMLElement | Window = window;
function updateCurrent() {
    const top = scroller instanceof Window ? 0 : scroller.getBoundingClientRect().top;
    // The last section whose heading has passed the top (plus a little), or the last one at the bottom of the page
    const offset = scroller instanceof Window ? (menu.value?.getBoundingClientRect().bottom ?? 120) + 40 : top + 80;
    let found = sections[0]!.id;
    for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (el && el.getBoundingClientRect().top <= offset) found = sec.id;
    }
    const atBottom =
        scroller instanceof Window
            ? window.innerHeight + window.scrollY >= document.body.scrollHeight - 4
            : scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
    current.value = atBottom ? sections[sections.length - 1]!.id : found;
}
onMounted(() => {
    // Wide screens: the page content scrolls in its own area; phones: the whole window scrolls
    let el = menu.value?.parentElement ?? null;
    while (el && !['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) el = el.parentElement;
    scroller = el && el.scrollHeight > el.clientHeight ? el : window;
    scroller.addEventListener('scroll', updateCurrent, { passive: true });
    window.addEventListener('resize', updateCurrent);
    // Links like /settings#libraries open at that section
    const hash = useRoute().hash.slice(1);
    if (hash && sections.some((sec) => sec.id === hash)) setTimeout(() => jump(hash, 'auto'), 300);
    updateCurrent();
});
onBeforeUnmount(() => {
    scroller.removeEventListener('scroll', updateCurrent);
    window.removeEventListener('resize', updateCurrent);
});
// Phones: keep the highlighted button in view in the sideways-scrolling row
// (scrolls only the row: scrollIntoView would also move the page and cancel a jump in progress)
watch(current, (id) => {
    const nav = menu.value;
    const button = nav?.querySelector<HTMLElement>(`[data-section="${id}"]`);
    if (!nav || !button || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: button.offsetLeft - nav.clientWidth / 2 + button.offsetWidth / 2, behavior: 'smooth' });
});
const jump = (id: string, behavior: ScrollBehavior = 'smooth') => {
    current.value = id;
    document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' });
};

useHead({ title: 'Settings' });
</script>
