/** How covers of adult series (rated erotica or explicit) are shown, in this browser */
export type AdultCoverMode = 'show' | 'click' | 'blur';

const STORAGE_KEY = 'tranga-adult-covers';
const ADULT = new Set(['erotica', 'pornographic']);

/** The adult cover setting, and which series are adult (ratings loaded once from the API) */
export function useAdultCovers() {
    const mode = useState<AdultCoverMode>('adult-cover-mode', () => {
        if (import.meta.client) {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved === 'show' || saved === 'click' || saved === 'blur') return saved;
            } catch {
                /* storage blocked */
            }
        }
        return 'show';
    });
    const ratings = useState<Record<string, string> | null>('content-ratings', () => null);
    /** Covers revealed by a click (until the page is reloaded) */
    const revealed = useState<Record<string, boolean>>('adult-covers-revealed', () => ({}));
    const api = useTrangaApi();

    async function loadRatings() {
        try {
            ratings.value = await api.call<Record<string, string>>('v2/ExtraMetadata/ContentRatings');
        } catch {
            ratings.value = {}; // older API
        }
    }
    if (import.meta.client && ratings.value === null && mode.value !== 'show') loadRatings();

    function setMode(m: AdultCoverMode) {
        mode.value = m;
        try {
            localStorage.setItem(STORAGE_KEY, m);
        } catch {
            /* storage blocked: kept until the page is reloaded */
        }
        if (m !== 'show' && ratings.value === null) loadRatings();
    }

    const isAdult = (mangaId: string) => ADULT.has(ratings.value?.[mangaId] ?? '');
    /** Whether this series' cover is hidden right now */
    const isHidden = (mangaId: string) => mode.value !== 'show' && isAdult(mangaId) && !(mode.value === 'click' && revealed.value[mangaId]);
    function reveal(mangaId: string) {
        if (mode.value === 'click') revealed.value = { ...revealed.value, [mangaId]: true };
    }
    return { mode, setMode, isAdult, isHidden, reveal, loadRatings };
}
