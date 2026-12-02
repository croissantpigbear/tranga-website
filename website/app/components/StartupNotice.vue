<template>
    <div v-if="state !== 'ready'" class="fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm shadow-lg rounded-lg bg-default">
        <UAlert
            :color="state === 'unreachable' ? 'warning' : 'info'"
            variant="subtle"
            :icon="state === 'unreachable' ? 'i-lucide-plug-zap' : 'i-lucide-loader-circle'"
            :ui="{ icon: state === 'unreachable' ? '' : 'animate-spin' }"
            :title="state === 'unreachable' ? 'Tranga isn\'t answering yet' : 'Tranga is starting'"
            :description="description" />
    </div>
</template>

<script setup lang="ts">
interface Startup {
    starting: boolean;
    step?: string | null;
    progress?: number | null;
}

/** ready: nothing shown; starting: start-up jobs running; unreachable: the API doesn't answer (restarting) */
const state = ref<'ready' | 'starting' | 'unreachable'>('ready');
const step = ref('');
const progress = ref<number | null>(null);
const config = useRuntimeConfig();
let timer: ReturnType<typeof setTimeout> | undefined;
let wasBusy = false;

const description = computed(() => {
    if (state.value === 'unreachable') return 'It may be restarting. This page checks again every few seconds.';
    const pct = progress.value ? ` · ${Math.round(progress.value * 100)}%` : '';
    return `${step.value || 'Getting ready'}${pct}. You can use Tranga meanwhile; downloads start when this is done.`;
});

async function check() {
    clearTimeout(timer);
    try {
        // Plain $fetch: this shouldn't send anyone to the login page or show errors
        const s = await $fetch<Startup>(`${config.public.openFetch.api.baseURL}v2/Activity/Startup`);
        if (s?.starting) {
            state.value = 'starting';
            step.value = s.step ?? '';
            progress.value = s.progress ?? null;
            wasBusy = true;
            timer = setTimeout(check, 3000);
        } else {
            state.value = 'ready';
            // Just finished starting (or came back): show fresh data
            if (wasBusy) refreshNuxtData();
            wasBusy = false;
        }
    } catch (e) {
        const status = (e as { statusCode?: number; status?: number })?.statusCode ?? (e as { status?: number })?.status;
        // 401: logged out (the login page handles that); 404/405: an older API without this check
        if (status === 401 || status === 404 || status === 405) {
            state.value = 'ready';
            return;
        }
        state.value = 'unreachable';
        wasBusy = true;
        timer = setTimeout(check, 4000);
    }
}

onMounted(check);
onBeforeUnmount(() => clearTimeout(timer));
</script>
