/**
 * Запрос, ответ которого нужен один раз за вкладку: такие данные меняются
 * только выкладкой бэка. Неудача не кэшируется: следующий заход попробует снова.
 */
export const cachedRequest = <T>(load: () => Promise<T>): (() => Promise<T>) => {
    let cache: Promise<T> | null = null;
    return () => {
        if (!cache) {
            const request = load();
            request.catch(() => {
                if (cache === request) cache = null;
            });
            cache = request;
        }
        return cache;
    };
};
