/** What the library index knows about one manga, for filtering */
export interface MangaFacets {
    writers: string[];
    artists: string[];
    publishers: string[];
    genres: string[];
    /** MangaDex content rating, or estimated from MangaUpdates genres; undefined if unknown */
    rating?: 'safe' | 'suggestive' | 'erotica' | 'pornographic';
    /** true once all sources (Tranga, MangaDex, MangaUpdates) have been asked */
    complete: boolean;
    /** when the facets were gathered (ms) */
    at: number;
}

export type RatingFilterValue = NonNullable<MangaFacets['rating']> | 'unknown';

export type DownloadingFilterValue = 'yes' | 'no';
export type ProgressFilterValue = 'complete' | 'waiting' | 'none';
export type UpdatedFilterValue = 'week' | 'month' | 'stale';
export type TypeFilterValue = 'manga' | 'manhwa' | 'manhua' | 'other';
export type WarningFilterValue = 'dropped' | 'licensed';

/** Facts the API gives for every series (GET v2/Manga/FilterFacts) */
export interface FilterFacts {
    year?: number | null;
    originalLanguage?: string | null;
    chapters: number;
    downloaded: number;
    lastNewChapterUtc?: string | null;
}

export interface MangaFilter {
    /** Tranga release status (any of) */
    statuses: string[];
    /** Whether a website is set to download the series (any of) */
    downloading: DownloadingFilterValue[];
    /** Warnings (any of): translation looks dropped, officially licensed in English. (Named "translation" for old links.) */
    translation: WarningFilterValue[];
    /** Started in or after this year */
    yearFrom: number | null;
    /** Started in or before this year */
    yearTo: number | null;
    /** Downloading from one of these websites */
    websites: string[];
    /** Download progress (any of) */
    progress: ProgressFilterValue[];
    /** When a new chapter was last found (any of) */
    updated: UpdatedFilterValue[];
    /** Manga / manhwa / manhua (any of) */
    types: TypeFilterValue[];
    /** Content rating (any of) */
    ratings: RatingFilterValue[];
    /** any of */
    writers: string[];
    /** any of */
    artists: string[];
    /** any of */
    publishers: string[];
    /** all of */
    genres: string[];
}

export const emptyMangaFilter = (): MangaFilter => ({
    statuses: [],
    downloading: [],
    translation: [],
    yearFrom: null,
    yearTo: null,
    websites: [],
    progress: [],
    updated: [],
    types: [],
    ratings: [],
    writers: [],
    artists: [],
    publishers: [],
    genres: [],
});

export function activeFilterCount(f: MangaFilter): number {
    return (Object.values(f) as unknown[]).reduce<number>(
        (n, v) => n + (Array.isArray(v) ? v.length : typeof v === 'number' ? 1 : 0),
        0
    );
}

/** True if the filter uses the facts the API gives for every series (year, progress, last new chapter, type) */
export function filterNeedsFacts(f: MangaFilter): boolean {
    return f.yearFrom != null || f.yearTo != null || !!(f.progress?.length || f.updated?.length || f.types?.length);
}

/** Manga (Japanese), manhwa (Korean), manhua (Chinese), from the original language */
export function typeOf(language?: string | null): TypeFilterValue {
    const l = (language ?? '').toLowerCase();
    return l.startsWith('ja') ? 'manga' : l.startsWith('ko') ? 'manhwa' : l.startsWith('zh') ? 'manhua' : 'other';
}

const DAY = 24 * 60 * 60 * 1000;

/** A series is downloading when at least one of its websites is set to download it */
export const isDownloading = (m: { mangaConnectorIds?: { useForDownload: boolean }[] | null }) =>
    (m.mangaConnectorIds ?? []).some((id) => id.useForDownload);

/** Text for comparing titles: lower case, accents and punctuation removed ("Kanojo, Okarishimasu!" → "kanojo okarishimasu") */
export const searchText = (s: string) =>
    s
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

/** Whether a title contains every word of the search, in any order */
export function titleMatchesSearch(title: string, search: string): boolean {
    const words = searchText(search).split(' ').filter(Boolean);
    if (!words.length) return true;
    const t = searchText(title);
    return words.every((w) => t.includes(w));
}

/** True if the filter uses anything that needs the library index (everything except status) */
export function filterNeedsFacets(f: MangaFilter): boolean {
    return !!(f.ratings.length || f.writers.length || f.artists.length || f.publishers.length || f.genres.length);
}

const norm = (s: string) => s.trim().toLowerCase();
const hasAny = (have: string[], wanted: string[]) => {
    const set = new Set(have.map(norm));
    return wanted.some((w) => set.has(norm(w)));
};
const hasAll = (have: string[], wanted: string[]) => {
    const set = new Set(have.map(norm));
    return wanted.every((w) => set.has(norm(w)));
};

/**
 * Whether a manga passes the filter. Different fields are combined with AND;
 * within a field it's "any of", except genres which must all match.
 * Manga whose facets aren't indexed yet fail facet-based filters.
 */
export function mangaMatchesFilter(
    m: { releaseStatus?: string | null; mangaConnectorIds?: { mangaConnectorName: string; useForDownload: boolean }[] | null },
    facets: MangaFacets | undefined,
    f: MangaFilter,
    flags: { translationDropped?: boolean; licensed?: boolean; facts?: FilterFacts } = {}
): boolean {
    if (f.statuses.length && !f.statuses.includes(m.releaseStatus ?? '')) return false;
    if (f.translation?.length && !((f.translation.includes('dropped') && flags.translationDropped) || (f.translation.includes('licensed') && flags.licensed)))
        return false;
    if (f.downloading?.length && !f.downloading.includes(isDownloading(m) ? 'yes' : 'no')) return false;
    if (f.websites?.length && !(m.mangaConnectorIds ?? []).some((id) => id.useForDownload && f.websites.includes(id.mangaConnectorName)))
        return false;
    if (filterNeedsFacts(f)) {
        const x = flags.facts;
        if (!x) return false;
        // Series without a known year don't pass a year filter
        if (f.yearFrom != null && !(x.year && x.year >= f.yearFrom)) return false;
        if (f.yearTo != null && !(x.year && x.year <= f.yearTo)) return false;
        if (f.progress?.length) {
            const progress: ProgressFilterValue = x.downloaded === 0 ? 'none' : x.downloaded >= x.chapters ? 'complete' : 'waiting';
            if (!f.progress.includes(progress)) return false;
        }
        if (f.updated?.length) {
            const age = x.lastNewChapterUtc ? Date.now() - Date.parse(x.lastNewChapterUtc) : Infinity;
            const ok =
                (f.updated.includes('week') && age <= 7 * DAY) ||
                (f.updated.includes('month') && age <= 30 * DAY) ||
                (f.updated.includes('stale') && age > 180 * DAY);
            if (!ok) return false;
        }
        if (f.types?.length && !f.types.includes(typeOf(x.originalLanguage))) return false;
    }
    if (!filterNeedsFacets(f)) return true;
    if (!facets) return false;
    if (f.ratings.length && !f.ratings.includes(facets.rating ?? 'unknown')) return false;
    if (f.writers.length && !hasAny(facets.writers, f.writers)) return false;
    if (f.artists.length && !hasAny(facets.artists, f.artists)) return false;
    if (f.publishers.length && !hasAny(facets.publishers, f.publishers)) return false;
    if (f.genres.length && !hasAll(facets.genres, f.genres)) return false;
    return true;
}

/** Distinct values (case-insensitive, first spelling wins), sorted A–Z — for the autocomplete lists */
export function distinctSorted(lists: Iterable<string[]>): string[] {
    const seen = new Map<string, string>();
    for (const list of lists) for (const v of list) if (v.trim() && !seen.has(norm(v))) seen.set(norm(v), v.trim());
    return [...seen.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

/** Merge lists without case-insensitive duplicates, keeping the first spelling */
export function mergeNames(...lists: (string[] | undefined)[]): string[] {
    return distinctSorted([lists.flatMap((l) => l ?? [])]);
}
