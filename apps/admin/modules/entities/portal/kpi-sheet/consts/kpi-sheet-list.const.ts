/** Общая страница «Google-таблицы KPI» (раздел «Настройки»). */
export const KPI_SHEET_LIST_TEXT = {
    title: 'Google-таблицы KPI',
    lead: 'Порталы, у которых запись KPI в Google-таблицу клиента включена или ссылка на таблицу указана. Настраивается в карточке портала — блок «Google-таблица KPI».',
    loading: 'Загрузка…',
    loadError: 'Список порталов не загрузился',
    portalsTitle: 'Порталы с таблицей',
    emptyTitle: 'Ни у одного портала таблица не задана',
    emptyDescription:
        'Ссылка на таблицу клиента задаётся в настройках приложения портала, группа «KPI-отчёт: Google-таблица клиента».',
    columns: {
        portal: 'Портал',
        spreadsheet: 'Таблица',
        enabled: 'Ночная запись',
        lastWritten: 'Последняя записанная дата',
        lastError: 'Ошибки записи за 31 день',
    },
    hourly: 'каждый час',
    noSpreadsheet: 'ссылка не задана или не разбирается',
    // count — порталов в списке.
    countLine: (count: number) => `порталов: ${count}`,
} as const;

/**
 * Неустранённые ошибки записи портала за 31 день — одна подпись для
 * карточки и общей страницы.
 */
export const KPI_SHEET_PORTAL_ERROR_TEXT = {
    // days — сколько дней с ошибкой.
    count: (days: number) => `Ошибки: ${days} дн.`,
    // day — «20.12», at — «21.12 04:31» или пусто.
    newest: (day: string, at: string | null) =>
        at ? `свежая — за ${day} (попытка ${at})` : `свежая — за ${day}`,
    unknownReason: 'Запись не удалась — причина не сохранена.',
} as const;
