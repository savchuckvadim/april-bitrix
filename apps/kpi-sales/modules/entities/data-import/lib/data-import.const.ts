/** Страница раздела внутри приложения (без обвязки отчёта). */
export const DATA_IMPORT_PATH = '/data-import';

/** Параметр адреса: какая загрузка открыта (`/data-import?import=<номер>`). */
export const DATA_IMPORT_ID_PARAM = 'import';
/** Шаг открытой загрузки (`&step=duplicates`). */
export const DATA_IMPORT_STEP_PARAM = 'step';
/** Экран новой загрузки (`?new=1`). */
export const DATA_IMPORT_NEW_PARAM = 'new';

/** Предел размера файла — как у бэка (10 МБ). */
export const DATA_IMPORT_MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Расширения, которые принимает бэк. */
export const DATA_IMPORT_FILE_EXTENSIONS = ['.xlsx', '.csv'] as const;

/** Атрибут accept поля выбора файла. */
/** Форматы шаблона: таблица Excel с пояснениями или CSV (заголовки и пример). */
export const DATA_IMPORT_TEMPLATE_FORMATS = ['xlsx', 'csv'] as const;
export type DataImportTemplateFormat =
    (typeof DATA_IMPORT_TEMPLATE_FORMATS)[number];

export const DATA_IMPORT_FILE_ACCEPT =
    '.xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv';

/** Компаний с совпадениями на странице списка. */
export const DATA_IMPORT_DUPLICATES_PAGE_SIZE = 25;

/**
 * Запасной опрос состояния, пока проверка, запись или откат идут: WS даёт
 * ход сразу, опрос — если событие потерялось или WS не поднялся.
 */
export const DATA_IMPORT_POLL_MS = 5_000;

/** Опрос списка загрузок портала, пока в нём есть идущие. */
export const DATA_IMPORT_LIST_POLL_MS = 15_000;

/** Сколько замечаний и компаний показывать до «Показать все». */
export const DATA_IMPORT_COLLAPSED_ITEMS = 10;
