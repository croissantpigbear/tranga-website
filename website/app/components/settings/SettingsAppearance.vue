<template>
    <SettingsSection title="Appearance" icon="i-lucide-palette" description="How the library looks in this browser (saved in this browser only).">
        <UFormField
            label="Adult covers"
            description="For series rated erotica or explicit (MangaDex's rating, or estimated from MangaUpdates/AniList). Series whose rating isn't known yet are shown normally.">
            <URadioGroup :model-value="mode" :items="items" value-key="value" @update:model-value="(v) => setMode(v as AdultCoverMode)" />
        </UFormField>
    </SettingsSection>
</template>

<script setup lang="ts">
import type { AdultCoverMode } from '~/composables/useAdultCovers';

const { mode, setMode } = useAdultCovers();
const items: { value: AdultCoverMode; label: string; description: string }[] = [
    { value: 'show', label: 'Show', description: 'Covers are shown as they are.' },
    { value: 'click', label: 'Blur until clicked', description: 'Blurred; click a cover to show it (until the page is reloaded).' },
    { value: 'blur', label: 'Always blur', description: 'Always blurred in the library.' },
];
</script>
