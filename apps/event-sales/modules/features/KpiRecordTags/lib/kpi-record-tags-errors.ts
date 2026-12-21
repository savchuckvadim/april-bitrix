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

const STATUS_VIEW: Record<number, KpiTagsErrorView> = {
    400: { text: TEXT.badRequest, action: null },
    403: { text: TEXT.forbidden, action: null },
    404: { text: TEXT.notFound, action: null },
    // Признаки изменил кто-то другой или строку сейчас пишут: обновить
    // запись — и честный выбор заново, и повтор после «занято».
    409: { text: TEXT.conflict, action: 'reload' },
    422: { text: TEXT.config, action: null },
    502: { text: TEXT.bitrix, action: 'retry' },
    503: { text: TEXT.unavailable, action: 'retry' },
};

/**
 * Причина от сервера — как есть: бэк пишет её для человека («Нельзя
 * снять последний источник продажи…», «Строку сейчас пишут…»). Массив —
 * это ответ валидатора полей, человеку он не говорит ничего.
 */
const serverText = (error: unknown): string | null => {
    const message = (error as { response?: { data?: { message?: unknown } } })
        ?.response?.data?.message;
    return typeof message === 'string' && message.trim() ? message : null;
};

/** Ошибка ручки «Изменить признаки» → текст и что предложить. */
export const toKpiTagsErrorView = (error: unknown): KpiTagsErrorView => {
    if (isSlowServerError(error)) {
        return { text: SLOW_SERVER_TEXT, action: 'retry' };
    }
    const status = getResponseStatus(error);
    const known = status !== undefined ? STATUS_VIEW[status] : undefined;
    const text = serverText(error);
    if (known) return { text: text ?? known.text, action: known.action };
    return { text: text ?? TEXT.unknown, action: 'retry' };
};
