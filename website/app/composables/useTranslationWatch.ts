/** What Tranga knows about a series' translation (see the API's TranslationWatch) */
export interface TranslationWatchEntry {
    mangaId: string;
    mangaName: string;
    /** Dropped: probably dropped by translators. Behind: newer chapters are translated somewhere your websites don't have. */
    verdict: 'Dropped' | 'Behind' | 'None';
    reason: string;
    originalStatus?: string | null;
    originalState?: string | null;
    originalChapters?: number | null;
    originalChaptersEstimated: boolean;
    translatedChapter?: number | null;
    trangaChapter?: number | null;
    gap?: number | null;
    lastTranslationUtc?: string | null;
    lastTranslationBy?: string | null;
    monthsSinceTranslation?: number | null;
    mangaUpdatesUrl?: string | null;
    checkedUtc: string;
    droppedSinceUtc?: string | null;
    dismissed: boolean;
    /** Other websites found to have the series, furthest first */
    alternatives?: ElsewhereAlternative[];
    alternativesCheckedUtc?: string | null;
}

/** The series on a website it isn't linked to yet */
export interface ElsewhereAlternative {
    website: string;
    name: string;
    idOnSite: string;
    url?: string | null;
    highestChapter?: number | null;
    chapters: number;
}

/** Shared list of series whose translation looks dropped (not dismissed); loaded once, refreshed on demand */
export function useTranslationWatch() {
    const entries = useState<TranslationWatchEntry[] | null>('translation-watch', () => null);
    const api = useTrangaApi();

    async function refresh() {
        try {
            entries.value = await api.call<TranslationWatchEntry[]>('v2/TranslationWatch');
        } catch {
            entries.value = []; // older API, or not logged in
        }
    }
    if (import.meta.client && entries.value === null) refresh();

    const dropped = computed(() => new Map((entries.value ?? []).filter((e) => e.verdict === 'Dropped').map((e) => [e.mangaId, e])));
    async function dismiss(mangaId: string) {
        await api.call(`v2/TranslationWatch/${encodeURIComponent(mangaId)}/Dismiss`, { method: 'POST' });
        await refresh();
    }
    return { entries, dropped, refresh, dismiss };
}
