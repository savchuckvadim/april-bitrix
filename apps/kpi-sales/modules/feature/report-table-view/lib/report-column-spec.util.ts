import type { RTableAction } from '@workspace/april-ui';
import { AIRTIME_COLUMN_CODE } from '@/modules/shared/lib/airtime-column.const';
import {
    INDICATOR_LABEL_PREFIX,
    columnLabelKey,
    isCallingBucketId,
} from '@/modules/shared/lib/indicator-labels';
import {
    isKpiBreakdownCode,
    kpiBreakdownBaseCode,
    kpiBreakdownBucketOf,
    kpiBreakdownTagOf,
} from '@/modules/shared/lib/kpi-breakdown-codes.util';
import {
    REPORT_AIRTIME_COLUMN,
    REPORT_BUCKET_COLUMNS,
    REPORT_CALLING_COLUMNS,
    REPORT_EVENT_COLUMNS,
    REPORT_PLAN_COLUMN,
    REPORT_TAG_COLUMN_ICON,
    REPORT_TAG_NAME_MARK,
    type ReportColumnGroup,
} from '../consts/report-columns.consts';
import type { ReportColumnIconCode } from '../consts/report-table-view.consts';

/**
 * Колонка таблицы отчёта по её коду (`action.code`): ключ личных настроек,
 * группа, короткое название и иконка по умолчанию. Код — innerCode события
 * (в т. ч. подколонки `…__tag__…` / `…__ct__…`), id бакета звонков или код
 * колонки плана `plan:<код>`.
 */

/** Что известно о колонке по коду; неизвестный код — всё null. */
export interface ReportColumnView {
    /** Группа; у колонки плана — null (её группа — группа факта справа). */
    group: ReportColumnGroup | null;
    /** Колонка плана: группа — по соседней колонке справа. */
    isPlan: boolean;
    short: string | null;
    icon: ReportColumnIconCode | null;
    /**
     * В режиме «Иконки» рядом с иконкой — короткий текст: у бакетов
     * длительности звонков иконка одна, различает их только текст.
     */
    iconWithText: boolean;
}

const UNKNOWN: ReportColumnView = {
    group: null,
    isPlan: false,
    short: null,
    icon: null,
    iconWithText: false,
};

const hasOwn = <T extends object>(
    map: T,
    key: string,
): key is Extract<keyof T, string> =>
    Object.prototype.hasOwnProperty.call(map, key);

const isPlanCode = (code: string): boolean =>
    code.startsWith(INDICATOR_LABEL_PREFIX.plan);

/**
 * Ключ колонки в личных настройках — как у своих названий: `ev:<код>`,
 * `call:<бакет>`; у колонки плана код уже ключ `plan:<код>`.
 */
export const reportColumnKey = (code: string): string =>
    isPlanCode(code) ? code : columnLabelKey(code);

const eventView = (code: string): ReportColumnView => {
    if (!hasOwn(REPORT_EVENT_COLUMNS, code)) return UNKNOWN;
    const { group, short, icon } = REPORT_EVENT_COLUMNS[code];
    return { group, isPlan: false, short, icon, iconWithText: false };
};

/** Подколонка: группа базы; корзина — своё название и иконка, признак — иконка признака. */
const breakdownView = (code: string): ReportColumnView => {
    const base = eventView(kpiBreakdownBaseCode(code));
    const bucket = kpiBreakdownBucketOf(code);
    if (bucket !== null) {
        const { short, icon } = REPORT_BUCKET_COLUMNS[bucket];
        return { ...base, short, icon };
    }
    const icon =
        kpiBreakdownTagOf(code) === null ? null : REPORT_TAG_COLUMN_ICON;
    return { ...base, short: null, icon };
};

export const reportColumnView = (
    code: string | undefined,
): ReportColumnView => {
    if (code === undefined) return UNKNOWN;
    if (isPlanCode(code)) {
        return {
            group: null,
            isPlan: true,
            ...REPORT_PLAN_COLUMN,
            iconWithText: false,
        };
    }
    if (isCallingBucketId(code)) {
        const { group, short, icon } = REPORT_CALLING_COLUMNS[code];
        return { group, isPlan: false, short, icon, iconWithText: true };
    }
    if (code === AIRTIME_COLUMN_CODE) {
        return { ...REPORT_AIRTIME_COLUMN, isPlan: false, iconWithText: false };
    }
    return isKpiBreakdownCode(code) ? breakdownView(code) : eventView(code);
};

/** Иконка колонки по ключу настроек (для выбора на странице настроек). */
export const defaultIconOfKey = (key: string): ReportColumnIconCode | null => {
    if (isPlanCode(key)) return REPORT_PLAN_COLUMN.icon;
    const prefix = [
        INDICATOR_LABEL_PREFIX.event,
        INDICATOR_LABEL_PREFIX.calling,
    ].find(item => key.startsWith(item));
    return prefix === undefined
        ? null
        : reportColumnView(key.slice(prefix.length)).icon;
};

/**
 * Короткое название колонки: из каталога по коду; у подколонки признака —
 * «в т. ч. <признак>» из названия; неизвестная колонка — как есть.
 */
export const reportColumnShortLabel = (
    action: Pick<RTableAction, 'code' | 'name'>,
): string => {
    const view = reportColumnView(action.code);
    if (view.short !== null) return view.short;
    const tagAt = action.name.lastIndexOf(REPORT_TAG_NAME_MARK);
    return tagAt < 0
        ? action.name
        : `в т. ч. ${action.name.slice(tagAt + REPORT_TAG_NAME_MARK.length)}`;
};
