export interface SafeWebUrlOptions {
    /** Только https: для картинок и ссылок, где http не годится. */
    httpsOnly?: boolean;
}

/**
 * Ссылка, которую можно отдать в `href` или `src`: только http и https
 * (с `httpsOnly` только https). Другие схемы (javascript:, data:) и
 * относительные адреса отбрасываются; пробелы по краям срезаются.
 */
export const safeWebUrl = (
    url: string | null | undefined,
    { httpsOnly = false }: SafeWebUrlOptions = {},
): string | null => {
    const trimmed = url?.trim();
    if (!trimmed) return null;
    try {
        const { protocol } = new URL(trimmed);
        return protocol === 'https:' || (!httpsOnly && protocol === 'http:') ? trimmed : null;
    } catch {
        return null;
    }
};
