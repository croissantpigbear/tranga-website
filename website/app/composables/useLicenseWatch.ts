/** A series with an official English release or chapters removed from MangaDex (fan translations likely stopping) */
export interface LicenseWatchEntry {
    mangaId: string;
    mangaName: string;
    officialUrl?: string | null;
    licensedSinceUtc?: string | null;
    removedChapters: number;
    removedNotDownloaded: number;
    removedSinceUtc?: string | null;
    otherWebsites: string[];
    dismissed: boolean;
}

/** Shared list of series with a (not dismissed) warning; loaded once, refreshed on demand */
export function useLicenseWatch() {
    const entries = useState<LicenseWatchEntry[] | null>('license-watch', () => null);
    const api = useTrangaApi();

    async function refresh() {
        try {
            entries.value = await api.call<LicenseWatchEntry[]>('v2/LicenseWatch');
        } catch {
            entries.value = []; // older API, or not logged in
        }
    }
    if (import.meta.client && entries.value === null) refresh();

    const byManga = computed(() => new Map((entries.value ?? []).map((e) => [e.mangaId, e])));
    async function dismiss(mangaId: string) {
        await api.call(`v2/LicenseWatch/${encodeURIComponent(mangaId)}/Dismiss`, { method: 'POST' });
        await refresh();
    }
    return { entries, byManga, refresh, dismiss };
}
