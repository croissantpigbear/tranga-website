<template>
    <UApp>
        <UHeader :toggle="true">
            <template #left>
                <NuxtLink to="/">
                    <div class="h-full flex gap-2 items-center">
                        <img src="/blahaj.png" class="h-lh cursor-grab" alt="Blahaj" />
                        <p
                            style="
                                background: linear-gradient(110deg, var(--color-pink), var(--color-blue));
                                background-clip: text;
                                -webkit-background-clip: text;
                                -webkit-text-fill-color: transparent;
                            "
                            class="font-bold cursor-pointer text-3xl max-sm:text-2xl">
                            Tranga
                        </p>
                    </div>
                </NuxtLink>
            </template>
            <template #body>
                <!-- Phone menu -->
                <UNavigationMenu :items="[...pages, ...phoneExtras, ...links]" orientation="vertical" variant="link" color="primary" />
            </template>
            <template #default>
                <!-- Main pages, one style; the current one is highlighted -->
                <UNavigationMenu :items="pages" orientation="horizontal" variant="link" color="primary" class="max-lg:hidden" />
            </template>
            <template #right>
                <UButton icon="i-lucide-plus" to="/search" color="primary" class="whitespace-nowrap">
                    <span class="max-sm:hidden">Add manga</span>
                </UButton>
                <UTooltip text="Switch light / dark mode">
                    <UColorModeButton color="neutral" variant="ghost" class="max-sm:hidden" />
                </UTooltip>
                <UDropdownMenu :items="[links]" :content="{ align: 'end' }">
                    <UButton icon="i-lucide-ellipsis" color="neutral" variant="ghost" aria-label="More links" class="max-lg:hidden" />
                </UDropdownMenu>
                <UTooltip v-if="auth.status.value?.enabled && auth.status.value.loggedIn" :text="`Log out ${auth.status.value.username ?? ''}`">
                    <UButton icon="i-lucide-log-out" variant="ghost" color="neutral" aria-label="Log out" @click="auth.logout()" />
                </UTooltip>
            </template>
        </UHeader>
        <StartupNotice />
        <UMain>
            <UPage>
                <!-- The same centred column as the header, so the page lines up with it on wide screens -->
                <div class="w-full max-w-(--ui-container) mx-auto">
                    <NuxtPage />
                </div>
            </UPage>
        </UMain>
    </UApp>
</template>

<script setup lang="ts">
import type { NavigationMenuItem } from '#ui/components/NavigationMenu.vue';

const auth = useAuth();

const colorMode = useColorMode();
const route = useRoute();
const pages = computed<NavigationMenuItem[]>(() => [
    { label: 'Library', to: '/', icon: 'i-lucide-library-big', active: route.path === '/' || route.path.startsWith('/manga') },
    {
        label: 'Activity',
        // Back goes to where you came from; not from Activity itself (that would nest the address forever)
        to: route.path.startsWith('/actions') ? '/actions' : `/actions?return=${encodeURIComponent(route.fullPath)}`,
        icon: 'i-lucide-activity',
        active: route.path.startsWith('/actions'),
    },
    { label: 'Calendar', to: '/calendar', icon: 'i-lucide-calendar-days', active: route.path.startsWith('/calendar') },
    { label: 'Settings', to: '/settings', icon: 'i-lucide-settings', active: route.path.startsWith('/settings') },
]);

// Phones: the light / dark switch is in the menu
const phoneExtras = computed<NavigationMenuItem[]>(() => [
    {
        label: colorMode.value === 'dark' ? 'Light mode' : 'Dark mode',
        icon: colorMode.value === 'dark' ? 'i-lucide-sun' : 'i-lucide-moon',
        onSelect: () => (colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'),
    },
]);

// For developers: source code and API docs ("…" menu)
const links = computed(() => [
    { label: 'Tranga-Plus API on GitHub', to: 'https://github.com/croissantpigbear/tranga/tree/tranga-plus', icon: 'i-lucide-github', target: '_blank' },
    {
        label: 'Tranga-Plus website on GitHub',
        to: 'https://github.com/croissantpigbear/tranga-website/tree/tranga-plus',
        icon: 'i-lucide-github',
        target: '_blank',
    },
    { label: 'API documentation (Swagger)', to: `${useRuntimeConfig().public.openFetch.api.baseURL}swagger`, icon: 'i-lucide-book-open', target: '_blank' },
]);
</script>
