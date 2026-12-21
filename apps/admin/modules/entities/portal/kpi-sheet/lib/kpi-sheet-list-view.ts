import {
    KPI_SHEET_LIST_TEXT,
    KPI_SHEET_PORTAL_ERROR_TEXT,
} from '../consts/kpi-sheet-list.const';
import { KPI_SHEET_TEXT } from '../consts/kpi-sheet.const';
import type { KpiSheetPortalItem, KpiSheetPortalList } from '../model';
import { kpiSheetErrorText } from './kpi-sheet-error';
import { dateTimeLabel, dayLabel } from './kpi-sheet-format';
import type { KpiSheetSpreadsheetView } from './kpi-sheet-view';

/**
 * Строка портала в общем списке и в карточке: таблица, последняя
 * записанная дата и неустранённые ошибки. Ошибки портала собираются
 * ТОЛЬКО в `kpiSheetPortalErrorView` — карточка и страница берут их
 * оттуда, форма ответа по ошибкам правится в одном месте.
 */

/** Портал в списке по домену (регистр и пробелы не важны). */
export const kpiSheetPortalOf = (
    list: KpiSheetPortalList | undefined,
    domain: string,
): KpiSheetPortalItem | null => {
    const key = domain.trim().toLowerCase();
    return (
        list?.portals.find(item => item.domain.trim().toLowerCase() === key) ??
        null
    );
};

/**
 * Строка портала для карточки: список ещё грузится, не загрузился или
 * готов (портала в нём нет — null). Только готовый список даёт «ещё не
 * писали» и «нет» ошибок; иначе этого никто не знает.
 */
export type KpiSheetListState =
    | { kind: 'loading' }
    | { kind: 'failed'; text: string }
    | { kind: 'ready'; item: KpiSheetPortalItem | null };

export const kpiSheetListState = (
    list: { data: KpiSheetPortalList | undefined; error: unknown },
    domain: string,
): KpiSheetListState => {
    if (list.data) {
        return { kind: 'ready', item: kpiSheetPortalOf(list.data, domain) };
    }
    return list.error
        ? { kind: 'failed', text: kpiSheetErrorText(list.error) }
        : { kind: 'loading' };
};

/** Вместо фактов из списка, пока его нет: «загрузка…» или «не загрузилось: …». */
export const kpiSheetListPendingText = (
    state: KpiSheetListState,
): string | null => {
    if (state.kind === 'loading') return KPI_SHEET_TEXT.listLoading;
    if (state.kind === 'failed') return KPI_SHEET_TEXT.listFailed(state.text);
    return null;
};

/**
 * Таблица портала в списке: ссылка; нет ID — ссылка не задана или не
 * разбирается (сырой ссылки список не отдаёт), и это всегда проблема:
 * в список попадают порталы с включённой записью или указанной ссылкой.
 */
export const kpiSheetItemSpreadsheetView = (
    item: KpiSheetPortalItem,
): KpiSheetSpreadsheetView =>
    item.spreadsheetUrl
        ? { kind: 'link', url: item.spreadsheetUrl }
        : {
              kind: 'text',
              text: KPI_SHEET_LIST_TEXT.noSpreadsheet,
              problem: true,
          };

/** Последняя записанная дата: «20.12 (записан 21.12 04:31)» и пометка. */
export interface KpiSheetLastWrittenView {
    text: string;
    /** Записан в другой файл или лист — пометка сервера; нет — null. */
    note: string | null;
}

export const kpiSheetLastWrittenView = (
    item: KpiSheetPortalItem | null,
): KpiSheetLastWrittenView => {
    if (!item?.lastWrittenDay) {
        return { text: KPI_SHEET_TEXT.neverWritten, note: null };
    }
    const day = dayLabel(item.lastWrittenDay);
    const at = dateTimeLabel(item.lastWrittenAt);
    return {
        text: at ? KPI_SHEET_TEXT.lastWrittenLine(day, at) : day,
        note: item.lastWrittenNote,
    };
};

/** Неустранённые ошибки портала: сколько дней и самая свежая. */
export interface KpiSheetPortalErrorView {
    /** «Ошибки: 3 дн.». */
    count: string;
    /** Причина самой свежей по-русски. */
    text: string;
    /** «свежая — за 20.12 (попытка 21.12 04:31)»; сервер её не прислал — null. */
    newest: string | null;
}

const ERR = KPI_SHEET_PORTAL_ERROR_TEXT;

/**
 * Ошибки портала для показа: дни за 31 день, где последняя попытка не
 * прошла (удачная запись другого дня их не гасит), и самая свежая из
 * них. Ошибок нет — null. Сервер разошёлся сам с собой (дней 0, а ошибка
 * есть) — показываем ошибку как один день.
 */
export const kpiSheetPortalErrorView = (
    item: KpiSheetPortalItem | null,
): KpiSheetPortalErrorView | null => {
    if (!item) return null;
    const error = item.lastError;
    const days = Math.max(item.errorDays, error ? 1 : 0);
    if (days === 0) return null;
    return {
        count: ERR.count(days),
        text: error?.error.trim() || ERR.unknownReason,
        newest: error
            ? ERR.newest(dayLabel(error.day), dateTimeLabel(error.at))
            : null,
    };
};
