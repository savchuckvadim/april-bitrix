/**
 * Вид таблиц отчёта в блобе UI-настроек: вид шапки, свои иконки колонок и
 * подсвеченные колонки (личные настройки сотрудника). Блоб пришёл с бэка
 * или из кэша — значения могли протухнуть или испортиться, поэтому
 * гидрация чистит их; непонятное — как по умолчанию.
 */
// Прямой путь к константам, не барель фичи: этот файл входит в редьюсер стора.
import {
    REPORT_TABLE_COLUMN_KEY_PATTERN,
    REPORT_TABLE_HEADER_MODES,
    REPORT_TABLE_VIEW_DEFAULTS,
    REPORT_TABLE_VIEW_LIMITS,
    isReportColumnIconCode,
    type ReportColumnIconCode,
    type ReportTableHeaderMode,
    type ReportTableViewSettings,
} from '@/modules/feature/report-table-view/consts/report-table-view.consts';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isColumnKey = (value: unknown): value is string =>
    typeof value === 'string' &&
    value.length <= REPORT_TABLE_VIEW_LIMITS.keyLength &&
    REPORT_TABLE_COLUMN_KEY_PATTERN.test(value);

const isHeaderMode = (value: unknown): value is ReportTableHeaderMode =>
    typeof value === 'string' &&
    (REPORT_TABLE_HEADER_MODES as readonly string[]).includes(value);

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
export function sanitizeReportTableView(raw: unknown): ReportTableViewSettings {
    if (!isRecord(raw)) return REPORT_TABLE_VIEW_DEFAULTS;
    return {
        headerMode: isHeaderMode(raw.headerMode)
            ? raw.headerMode
            : REPORT_TABLE_VIEW_DEFAULTS.headerMode,
        icons: sanitizeIcons(raw.icons),
        filled: sanitizeFilled(raw.filled),
    };
}

/** Своя иконка колонки; null — снова по типу показателя. */
export const withColumnIcon = (
    settings: ReportTableViewSettings,
    key: string,
    icon: ReportColumnIconCode | null,
): ReportTableViewSettings => {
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
    settings: ReportTableViewSettings,
    key: string,
    filled: boolean,
): ReportTableViewSettings => {
    const rest = settings.filled.filter(current => current !== key);
    return sanitizeReportTableView({
        ...settings,
        filled: filled ? [...rest, key] : rest,
    });
};
