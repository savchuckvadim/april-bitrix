/** Ключ кэша раздела «База данных». */
export const DB_TABLES_CACHE_KEY = ['db-tables'] as const;

/** Сколько самых больших таблиц показывать, пока не нажали «Показать все». */
export const DB_TABLES_TOP = 30;

export const DB_TABLES_TEXT = {
    title: 'База данных',
    loadError: 'Таблицы не загрузились',
    cleaned: 'Таблицы очищены',
    cleanError: 'Очистка не выполнена',
} as const;
