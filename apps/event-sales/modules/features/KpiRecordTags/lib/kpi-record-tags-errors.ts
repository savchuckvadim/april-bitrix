import {
    SLOW_SERVER_TEXT,
    getResponseStatus,
    isSlowServerError,
} from '@/modules/shared/lib/request-error';
import { KPI_TAGS_ERROR_TEXT as TEXT } from './kpi-record-tags-texts';

/**
 * Что предложить человеку после ошибки: перечитать запись (её изменили),
 * повторить то же действие (временный сбой) или ничего (правка закрыта).
 */
export type KpiTagsErrorAction = 'reload' | 'retry' | null;

export interface KpiTagsErrorView {
    text: string;
    action: KpiTagsErrorAction;
}

interface StatusView extends KpiTagsErrorView {
    /** Бэк пишет на этот код текст для человека — его можно показать. */
    serverText: boolean;
}

const STATUS_VIEW: Record<number, StatusView> = {
    400: { text: TEXT.badRequest, action: null, serverText: true },
    // Сессия портала не открылась или устарела: текст гарда технический.
    401: { text: TEXT.session, action: null, serverText: false },
    403: { text: TEXT.forbidden, action: null, serverText: true },
    404: { text: TEXT.notFound, action: null, serverText: true },
    // Признаки изменил кто-то другой или строку сейчас пишут: обновить
    // запись — и честный выбор заново, и повтор после «занято».
    409: { text: TEXT.conflict, action: 'reload', serverText: true },
    422: { text: TEXT.config, action: null, serverText: true },
    502: { text: TEXT.bitrix, action: 'retry', serverText: true },
    503: { text: TEXT.unavailable, action: 'retry', serverText: true },
};

const CYRILLIC = /[а-яё]/i;
/**
 * Латинское слово от четырёх букв — признак технического текста
 * («Validation failed», «requesterUserId…», «Bearer»). «KPI» в текстах для
 * людей встречается — его пропускаем.
 */
const TECHNICAL_WORD = /[A-Za-z]{4,}/;

/** Текст для человека: по-русски и без технических слов. */
const isHumanText = (value: unknown): value is string =>
    typeof value === 'string' &&
    CYRILLIC.test(value) &&
    !TECHNICAL_WORD.test(value);

/**
 * Причина от сервера для человека. Глобальный фильтр бэка отдаёт любой
 * 400 как `{ message: 'Validation failed', errors: [текст] }`, остальные —
 * текстом в `message` (бывает и массивом). Берём первый русский текст без
 * технических слов: сначала `errors`, потом `message`.
 */
const serverText = (error: unknown): string | null => {
    const data = (
        error as {
            response?: { data?: { message?: unknown; errors?: unknown } };
        }
    )?.response?.data;
    const candidates: unknown[] = [
        ...(Array.isArray(data?.errors) ? data.errors : []),
        ...(Array.isArray(data?.message) ? data.message : [data?.message]),
    ];
    const text = candidates.find(isHumanText);
    return text ? text.trim() : null;
};

/** Ошибка ручки «Изменить признаки» → текст и что предложить. */
export const toKpiTagsErrorView = (error: unknown): KpiTagsErrorView => {
    if (isSlowServerError(error)) {
        return { text: SLOW_SERVER_TEXT, action: 'retry' };
    }
    const status = getResponseStatus(error);
    const known = status !== undefined ? STATUS_VIEW[status] : undefined;
    // 500 и прочее: сырой текст исключения людям не показываем.
    if (!known) return { text: TEXT.unknown, action: 'retry' };
    const text = known.serverText ? serverText(error) : null;
    return { text: text ?? known.text, action: known.action };
};
