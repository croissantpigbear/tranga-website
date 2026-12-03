<template>
    <TrangaPage>
        <div class="flex flex-col items-center justify-center gap-10">
            <div class="flex flex-row max-sm:flex-col justify-evenly items-center">
                <MangaCard v-if="manga" :manga="manga" :expanded="true" />
                <USkeleton v-else class="max-w-[600px] w-full h-[350px]" />
                <UButton
                    icon="i-lucide-merge"
                    :class="[
                        reverse ? 'min-sm:-rotate-90 rotate-0' : 'min-sm:rotate-90 rotate-180',
                        'transition-transform duration-200 p-5 ml-6 mr-10 mt-10 mb-6',
                        'rounded-full',
                    ]"
                    size="xl"
                    variant="soft"
                    color="primary"
                    @click="reverse = !reverse" />
                <MangaCard v-if="target" :manga="target" :expanded="true" />
                <USkeleton v-else class="max-w-[600px] w-full h-[350px]" />
            </div>
            <p class="text-sm text-muted max-w-xl text-center">
                The series the arrow points <b>to</b> is kept. It gets the other's websites, names (as alternative titles) and links,
                and the other's downloaded chapters are moved into its folder. The other series is then removed. Click the arrow to
                swap. Downloaded files are never deleted.
            </p>
            <p class="text-red-500 font-bold min-sm:text-xl">This can't be undone!</p>
            <UButton color="warning" variant="outline" class="w-fit" icon="i-lucide-merge" :loading="merging" @click="merge">Merge</UButton>
        </div>
    </TrangaPage>
</template>

<script setup lang="ts">
const route = useRoute();
const targetId = route.params.targetId as string;
const mangaId = route.params.mangaId as string;

const reverse = ref(false);
const { data: target } = await useApi('/v2/Manga/{MangaId}', {
    path: { MangaId: targetId },
    key: FetchKeys.Manga.Id(targetId),
    server: false,
});
const { data: manga } = await useApi('/v2/Manga/{MangaId}', {
    path: { MangaId: mangaId },
    key: FetchKeys.Manga.Id(mangaId),
    server: false,
});

// The arrow points from the series that is merged (and removed) to the one that is kept
const toast = useToast();
const api = useTrangaApi();
const merging = ref(false);
const merge = async () => {
    const from = reverse.value ? targetId : mangaId;
    const to = reverse.value ? mangaId : targetId;
    merging.value = true;
    try {
        const message = await api.call<string>(`v2/Manga/${encodeURIComponent(from)}/MergeInto/${encodeURIComponent(to)}`, { method: 'POST' });
        toast.add({ title: 'Merged', description: message, color: 'success', icon: 'i-lucide-merge' });
        await refreshNuxtData([FetchKeys.Manga.All, FetchKeys.Manga.Id(to)]);
        navigateTo(`/manga/${to}`);
    } catch (e) {
        toast.add({ title: "Couldn't merge", description: api.messageOf(e), color: 'error', icon: 'i-lucide-circle-x' });
    } finally {
        merging.value = false;
    }
};

useHead({ title: 'Confirm merge' });
</script>
