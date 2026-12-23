/**
 * Origin адреса API для заблаговременного соединения (preconnect):
 * `https://api.kpi.ru/` → `https://api.kpi.ru`. Пустой или битый адрес —
 * null: подсказки браузеру не будет, всё работает как без неё.
 */
export const toOrigin = (url: string | null | undefined): string | null => {
    if (!url) return null;
    try {
        const { origin, protocol } = new URL(url);
        if (protocol !== 'http:' && protocol !== 'https:') return null;
        return origin;
    } catch {
        return null;
    }
};
