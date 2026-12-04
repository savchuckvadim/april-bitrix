/**
 * Раскрытые разделы (уровни цели, группы пунктов): нажатие на заголовок
 * раскрывает свёрнутый раздел и сворачивает раскрытый. Чистая функция.
 */
export const toggleOpenKey = (
    open: ReadonlySet<string>,
    key: string,
): ReadonlySet<string> => {
    const next = new Set(open);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
};
