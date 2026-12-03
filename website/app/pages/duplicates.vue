<template>
    <TrangaPage>
        <template #title>
            <p class="text-2xl font-semibold max-sm:text-xl">Possible duplicates</p>
        </template>
        <template #actions>
            <UButton icon="i-lucide-refresh-cw" variant="outline" color="neutral" :loading="loading" @click="load">Check again</UButton>
        </template>

        <div class="flex flex-col gap-4 pb-10 max-w-5xl mx-auto w-full">
            <p class="text-sm text-muted">
                Series that look like the same one: the same MangaUpdates entry, the same link, the same name, or one listing the other's
                name as an alternative title. Different parts of a series (sequels, side stories) and adult or coloured editions aren't
                listed. Keep one and merge the others into it, or mark them as not duplicates.
            </p>

            <USkeleton v-if="groups === null" class="h-40 w-full" />
            <UAlert v-else-if="error" color="error" variant="subtle" icon="i-lucide-circle-x" :description="error" />
            <div v-else-if="groups.length === 0" class="flex flex-col items-center gap-2 py-16 text-muted text-sm">
                <UIcon name="i-lucide-copy-check" class="size-8 text-dimmed" />
                <p>No possible duplicates found.</p>
            </div>

            <UCard v-for="(g, gi) in groups ?? []" :key="g.series.map((s) => s.mangaId).join('|')">
                <div class="flex flex-col gap-3">
                    <div v-for="(s, si) in g.series" :key="s.mangaId" class="flex flex-row flex-wrap items-center gap-3">
                        <NuxtLink :to="`/manga/${s.mangaId}`" class="shrink-0">
                            <AdultCoverGuard :manga-id="s.mangaId" class="w-12 rounded">
                                <FallbackImage :src="coverUrl(s.mangaId)" :alt="`${s.name} cover`" class="w-12 aspect-[2/3] object-cover rounded bg-elevated" />
                            </AdultCoverGuard>
                        </NuxtLink>
                        <div class="grow min-w-0">
                            <NuxtLink :to="`/manga/${s.mangaId}`" class="font-medium hover:underline">{{ s.name }}</NuxtLink>
                            <p class="text-xs text-muted">
                                {{ s.downloaded }} of {{ s.chapters }} chapters downloaded<template v-if="!s.hasLibrary"> · no download folder</template>
                                <template v-if="s.websites.length"> · {{ s.websites.map((w) => w.replace(' *', ' (downloading)')).join(', ') }}</template>
                            </p>
                        </div>
                        <UBadge v-if="si === 0" color="success" variant="subtle" size="sm">Most downloaded</UBadge>
                        <UButton
                            v-else
                            size="xs"
                            variant="soft"
                            icon="i-lucide-merge"
                            :to="`/manga/${s.mangaId}/merge/${g.series[0]!.mangaId}`"
                            :title="`Merge into ${g.series[0]!.name}`">
                            Merge into first
                        </UButton>
                    </div>
                    <ul class="text-xs text-muted list-disc pl-5">
                        <li v-for="r in reasons(g)" :key="r">{{ r }}</li>
                    </ul>
                    <div class="flex flex-row flex-wrap gap-2">
                        <UButton size="xs" variant="ghost" color="neutral" icon="i-lucide-x" :loading="ignoring === gi" @click="ignore(g, gi)">
                            Not duplicates
                        </UButton>
                    </div>
                </div>
            </UCard>
        </div>
    </TrangaPage>
</template>

<script setup lang="ts">
interface DuplicateSeries {
    mangaId: string;
    name: string;
    websites: string[];
    chapters: number;
    downloaded: number;
    hasLibrary: boolean;
}
interface DuplicateGroup {
    series: DuplicateSeries[];
    pairs: { a: string; b: string; reasons: string[] }[];
}

const api = useTrangaApi();
const toast = useToast();
const config = useRuntimeConfig();
const groups = ref<DuplicateGroup[] | null>(null);
const error = ref('');
const loading = ref(false);
const ignoring = ref<number>();

const coverUrl = (id: string) => `${config.public.openFetch.api.baseURL}v2/Manga/${id}/Cover/Small`;

async function load() {
    loading.value = true;
    error.value = '';
    try {
        groups.value = await api.call<DuplicateGroup[]>('v2/Duplicates');
    } catch (e) {
        error.value = api.messageOf(e);
        groups.value = [];
    } finally {
        loading.value = false;
    }
}
onMounted(load);

function reasons(g: DuplicateGroup): string[] {
    const name = new Map(g.series.map((s) => [s.mangaId, s.name]));
    const multi = g.pairs.length > 1;
    return g.pairs.flatMap((p) =>
        p.reasons.map((r) => (multi && !r.includes('"') ? `${name.get(p.a)} and ${name.get(p.b)}: ${r}` : r))
    );
}

async function ignore(g: DuplicateGroup, index: number) {
    ignoring.value = index;
    try {
        await api.call('v2/Duplicates/Ignore', { method: 'POST', body: { mangaIds: g.series.map((s) => s.mangaId) } });
        groups.value = (groups.value ?? []).filter((x) => x !== g);
    } catch (e) {
        toast.add({ title: "Couldn't save", description: api.messageOf(e), color: 'error', icon: 'i-lucide-circle-x' });
    } finally {
        ignoring.value = undefined;
    }
}

useHead({ title: 'Possible duplicates' });
</script>
