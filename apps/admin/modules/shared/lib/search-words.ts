/** Регистр и «ё» при поиске не важны. */
const normalize = (text: string): string =>
    text.toLowerCase().replace(/ё/g, 'е');

/**
 * Каждое слово запроса есть в тексте; порядок слов не важен. Пустой запрос
 * подходит к любому тексту.
 */
export const includesWords = (text: string, query: string): boolean => {
    const normalized = normalize(text);
    return normalize(query)
        .split(/\s+/)
        .every(word => normalized.includes(word));
};
