/**
 * Поля договора, которых у открытого периода на портале нет, из слепка сделки:
 * JSON с сервера, берутся только строковые значения.
 */
export const normalizeKeptFields = (raw: unknown): Record<string, string> => {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
    return Object.fromEntries(
        Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''),
    );
};
