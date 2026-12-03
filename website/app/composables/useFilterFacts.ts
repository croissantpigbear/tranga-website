import type { FilterFacts } from '~/utils/mangaFilter';

/** Year, original language, chapter counts and last new chapter of every series (one request; refreshed on demand) */
export function useFilterFacts() {
    const facts = useState<Record<string, FilterFacts> | null>('filter-facts', () => null);
    const api = useTrangaApi();
    let loading: Promise<void> | null = null;
    function load(force = false) {
        if ((facts.value && !force) || loading) return loading ?? Promise.resolve();
        loading = api
            .call<Record<string, FilterFacts>>('v2/Manga/FilterFacts')
            .then((f) => {
                facts.value = f;
            })
            .catch(() => {
                facts.value ??= {}; // older API: these filters match nothing
            })
            .finally(() => {
                loading = null;
            });
        return loading;
    }
    return { facts, load };
}
