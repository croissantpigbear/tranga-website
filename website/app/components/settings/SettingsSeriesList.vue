<template>
    <div class="rounded-lg bg-elevated p-3 flex flex-col gap-2">
        <p class="font-medium flex items-center gap-2"><UIcon name="i-lucide-sheet" class="size-4" />Series list (CSV)</p>
        <p class="text-sm text-muted">
            A spreadsheet of every series: title, website, link, library and download choices. Open it in Excel, Numbers or Google Sheets,
            keep it as a record, or import it into another Tranga. You can also import your own list to add many series at once.
        </p>
        <div class="flex flex-row flex-wrap gap-2">
            <UButton variant="soft" icon="i-lucide-download" :href="exportUrl" download external>Export series list</UButton>
            <UButton variant="soft" icon="i-lucide-list-plus" to="/import-list?return=/settings%23maintenance">Import a list…</UButton>
        </div>
    </div>
</template>

<script setup lang="ts">
const config = useRuntimeConfig();
const exportUrl = `${config.public.openFetch.api.baseURL}v2/SeriesList/Export`;
</script>
