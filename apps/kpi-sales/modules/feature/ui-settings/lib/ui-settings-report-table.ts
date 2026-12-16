/**
 * Вид таблиц отчёта в блобе UI-настроек: шапка и группы колонок (null —
 * «как у портала»), свои иконки колонок и подсвеченные колонки (личные
 * настройки сотрудника). Блоб пришёл с бэка или из кэша — значения могли
 * протухнуть или испортиться, поэтому гидрация чистит их; непонятное — как
 * по умолчанию.
 */
// Прямой путь к константам, не барель фичи: этот файл входит в редьюсер стора.
import {
    REPORT_TABLE_COLUMN_KEY_PATTERN,
    REPORT_TABLE_HEADER_MODE,
    REPORT_TABLE_PERSONAL_DEFAULTS,
    REPORT_TABLE_VIEW_LIMITS,
    isReportColumnIconCode,
    isReportTableHeaderMode,
    type ReportColumnIconCode,
    type ReportTableHeaderMode,
    type ReportTablePersonalSettings,
} from '@/modules/feature/report-table-view/consts/report-table-view.consts';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isColumnKey = (value: unknown): value is string =>
    typeof value === 'string' &&
    value.length <= REPORT_TABLE_VIEW_LIMITS.keyLength &&
    REPORT_TABLE_COLUMN_KEY_PATTERN.test(value);

/**
 * Шапка из блоба. Новый ключ `header` (значение или null — «как у
 * портала»); в блобе без него — прежний `headerMode`: тот писался и без
 * выбора сотрудника, поэтому «полные названия» из него — «как у портала»,
 * а короткие названия и иконки — его выбор.
 */
const sanitizeHeader = (
    raw: Record<string, unknown>,
): ReportTableHeaderMode | null => {
    if ('header' in raw) {
        return isReportTableHeaderMode(raw.header) ? raw.header : null;
    }
    const legacy = raw.headerMode;
    return isReportTableHeaderMode(legacy) &&
        legacy !== REPORT_TABLE_HEADER_MODE.full
        ? legacy
        : null;
};

const sanitizeIcons = (raw: unknown): Record<string, ReportColumnIconCode> => {
    if (!isRecord(raw)) return {};
    const entries = Object.entries(raw).filter(
        (entry): entry is [string, ReportColumnIconCode] =>
            isColumnKey(entry[0]) && isReportColumnIconCode(entry[1]),
    );
    return Object.fromEntries(entries.slice(0, REPORT_TABLE_VIEW_LIMITS.icons));
};

const sanitizeFilled = (raw: unknown): string[] =>
    Array.isArray(raw)
        ? [...new Set(raw.filter(isColumnKey))].slice(
              0,
              REPORT_TABLE_VIEW_LIMITS.filled,
          )
        : [];

/** Вид таблиц из блоба: только известные значения; не объект — по умолчанию. */
export function sanitizeReportTableView(
    raw: unknown,
): ReportTablePersonalSettings {
    if (!isRecord(raw)) return REPORT_TABLE_PERSONAL_DEFAULTS;
    return {
        header: sanitizeHeader(raw),
        groups: typeof raw.groups === 'boolean' ? raw.groups : null,
        icons: sanitizeIcons(raw.icons),
        filled: sanitizeFilled(raw.filled),
    };
}

/** Своя шапка; null — снова как у портала. */
export const withHeaderMode = (
    settings: ReportTablePersonalSettings,
    header: ReportTableHeaderMode | null,
): ReportTablePersonalSettings =>
    sanitizeReportTableView({ ...settings, header });

/** Свои группы колонок; null — снова как у портала. */
export const withGroups = (
    settings: ReportTablePersonalSettings,
    groups: boolean | null,
): ReportTablePersonalSettings =>
    sanitizeReportTableView({ ...settings, groups });

/** Шапка и группы — снова как у портала (иконки и заливка остаются). */
export const withPortalTableView = (
    settings: ReportTablePersonalSettings,
): ReportTablePersonalSettings =>
    sanitizeReportTableView({ ...settings, header: null, groups: null });

/** Своя иконка колонки; null — снова по типу показателя. */
export const withColumnIcon = (
    settings: ReportTablePersonalSettings,
    key: string,
    icon: ReportColumnIconCode | null,
): ReportTablePersonalSettings => {
    const rest = Object.fromEntries(
        Object.entries(settings.icons).filter(([current]) => current !== key),
    );
    return sanitizeReportTableView({
        ...settings,
        icons: icon === null ? rest : { ...rest, [key]: icon },
    });
};

/** Колонку подсветить или убрать подсветку. */
export const withColumnFilled = (
    settings: ReportTablePersonalSettings,
    key: string,
    filled: boolean,
): ReportTablePersonalSettings => {
    const rest = settings.filled.filter(current => current !== key);
    return sanitizeReportTableView({
        ...settings,
        filled: filled ? [...rest, key] : rest,
    });
};
