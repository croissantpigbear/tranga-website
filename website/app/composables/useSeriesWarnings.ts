/** Warnings shown on a series' cover (grid) and row (list): officially licensed / chapters removed, translation dropped */
export function useSeriesWarnings() {
    const { byManga } = useLicenseWatch();
    const { dropped } = useTranslationWatch();

    function warningsFor(mangaId: string): { kind: 'license' | 'dropped'; label: string; text: string }[] {
        const list: { kind: 'license' | 'dropped'; label: string; text: string }[] = [];
        const e = byManga.value.get(mangaId);
        if (e)
            list.push(
                e.officialUrl
                    ? { kind: 'license', label: 'Licensed', text: 'Officially licensed in English: fan translations may stop' }
                    : { kind: 'license', label: 'Chapters removed', text: `${e.removedChapters} chapters removed from MangaDex` }
            );
        const t = dropped.value.get(mangaId);
        if (t) list.push({ kind: 'dropped', label: 'Translation dropped?', text: `Translation probably dropped: ${t.reason}` });
        return list;
    }
    return { warningsFor };
}
