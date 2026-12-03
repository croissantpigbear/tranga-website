<template>
    <UFormField
        label="Dropped translations"
        description="Once a day, each downloading series is compared with Japan (via MangaUpdates) about once a week. A series is flagged when Japan is well ahead and no translated chapter has come out for a while.">
        <div v-if="settings" class="flex flex-col gap-2">
            <div class="flex flex-row flex-wrap items-center gap-x-6 gap-y-2">
                <USwitch v-model="settings.enabled" label="Check automatically" @update:model-value="saveSettings" />
                <SettingsSaveStatus :state="save.state.value" :error="save.error.value" />
            </div>
            <div class="flex flex-row flex-wrap items-center gap-2 text-sm">
                <span>Flag when Japan is at least</span>
                <UInputNumber v-model="settings.chapterGap" :min="1" :max="1000" size="sm" class="w-28" @update:model-value="saveDebounced" />
                <span>chapters ahead and nothing new was translated for</span>
                <UInputNumber v-model="settings.monthsWithoutRelease" :min="1" :max="60" size="sm" class="w-28" @update:model-value="saveDebounced" />
                <span>months.</span>
            </div>
            <p class="text-xs text-muted">
                Series on hiatus in Japan are never flagged. When Japan's chapter count isn't known, a series still running in Japan is
                flagged after twice as many months. Flagged series get a warning on their page, a badge on the cover, and one notification.
            </p>
            <p v-if="flagged !== null" class="text-xs">
                <template v-if="flagged.length">
                    {{ flagged.length }} {{ flagged.length === 1 ? 'series looks' : 'series look' }} dropped right now —
                    <NuxtLink to="/?translation=dropped" class="underline">show them</NuxtLink>.
                </template>
                <template v-else>No series look dropped right now.</template>
            </p>
        </div>
        <USkeleton v-else class="h-16 w-full" />
    </UFormField>
</template>

<script setup lang="ts">
interface Settings {
    enabled: boolean;
    monthsWithoutRelease: number;
    chapterGap: number;
}
const api = useTrangaApi();
const save = useSaveState();
const settings = ref<Settings | null>(null);
const { entries } = useTranslationWatch();
const flagged = computed(() => (entries.value === null ? null : entries.value.filter((e) => e.verdict === 'Dropped')));

onMounted(async () => {
    try {
        settings.value = await api.call<Settings>('v2/TranslationWatch/Settings');
    } catch {
        settings.value = null;
    }
});

const { refresh } = useTranslationWatch();
function saveSettings() {
    if (!settings.value) return;
    save.run(() => api.call('v2/TranslationWatch/Settings', { method: 'PUT', body: settings.value }).then(() => refresh()));
}
let timer: ReturnType<typeof setTimeout> | undefined;
function saveDebounced() {
    clearTimeout(timer);
    timer = setTimeout(saveSettings, 600);
}
</script>
