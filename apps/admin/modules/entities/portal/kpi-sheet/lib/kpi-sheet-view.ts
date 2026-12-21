import { KPI_SHEET_TEXT } from '../consts/kpi-sheet.const';
import {
    KPI_SHEET_DAY_KIND,
    KPI_SHEET_DAY_STATUS,
    type KpiSheetDay,
    type KpiSheetDayKind,
    type KpiSheetSettings,
    type KpiSheetStatus,
} from '../model';
import { dateTimeLabel, dayLabel, daysWord } from './kpi-sheet-format';

/**
 * Вид карточки «Google-таблица KPI»: что за день (записан, ошибка, в
 * другой таблице, не записан), подсказка дня, сводка месяца, строки
 * проблемных дней и подписи настроек.
 */

const T = KPI_SHEET_TEXT;

/**
 * День глазами админки. Сервер отдаёт день, записанный в другой файл или
 * лист, как «не писался» с пометкой — это отдельный вид; у ошибки пометка
 * та же, но вид — ошибка.
 */
export const kpiSheetDayKind = (day: KpiSheetDay): KpiSheetDayKind => {
    if (day.status === KPI_SHEET_DAY_STATUS.ok)
        return KPI_SHEET_DAY_KIND.written;
    if (day.status === KPI_SHEET_DAY_STATUS.error)
        return KPI_SHEET_DAY_KIND.error;
    return day.note ? KPI_SHEET_DAY_KIND.elsewhere : KPI_SHEET_DAY_KIND.missing;
};

/** Подсказка дня по наведению: когда записан и сколько строк, причина или пометка. */
export const kpiSheetDayTitle = (day: KpiSheetDay): string => {
    const label = dayLabel(day.day);
    switch (kpiSheetDayKind(day)) {
        case KPI_SHEET_DAY_KIND.written:
            return T.dayWritten(
                label,
                dateTimeLabel(day.syncedAt) ?? '—',
                day.rowsCount,
            );
        case KPI_SHEET_DAY_KIND.error:
            return T.dayError(label, day.error ?? T.dayErrorUnknown);
        case KPI_SHEET_DAY_KIND.elsewhere:
            return T.dayElsewhere(label, day.note ?? T.elsewhereFallback);
        default:
            return T.dayMissing(label);
    }
};

/** Сколько дней каждого вида. */
export const kpiSheetDayCounts = (
    days: readonly KpiSheetDay[],
): Record<KpiSheetDayKind, number> =>
    days.reduce<Record<KpiSheetDayKind, number>>(
        (counts, day) => {
            const kind = kpiSheetDayKind(day);
            return { ...counts, [kind]: counts[kind] + 1 };
        },
        { written: 0, error: 0, elsewhere: 0, missing: 0 },
    );

/** Сводка дней месяца словами; строки на листе — из сводки сервера. */
export const kpiSheetSummaryText = (
    days: readonly KpiSheetDay[],
    rows: number,
): string => {
    const counts = kpiSheetDayCounts(days);
    return T.summaryLine(
        counts.written,
        counts.error,
        counts.elsewhere,
        counts.missing,
        rows,
    );
};

/** Строка о проблемных днях: дни с одной причиной — вместе. */
export interface KpiSheetDayProblem {
    /** «20.12, 21.12». */
    days: string;
    text: string;
    kind: typeof KPI_SHEET_DAY_KIND.error | typeof KPI_SHEET_DAY_KIND.elsewhere;
}

/**
 * Ошибки и дни в другой таблице под сеткой дней: одна строка на причину
 * (ночь пишет несколько дней — одна ошибка не повторяется трижды).
 * Сначала ошибки, потом пометки; порядок причин — по первому дню.
 */
export const kpiSheetDayProblems = (
    days: readonly KpiSheetDay[],
): KpiSheetDayProblem[] => {
    const groups = new Map<
        string,
        { kind: KpiSheetDayProblem['kind']; text: string; days: string[] }
    >();
    for (const day of days) {
        const kind = kpiSheetDayKind(day);
        if (
            kind !== KPI_SHEET_DAY_KIND.error &&
            kind !== KPI_SHEET_DAY_KIND.elsewhere
        ) {
            continue;
        }
        const text =
            kind === KPI_SHEET_DAY_KIND.error
                ? (day.error ?? T.dayErrorUnknown)
                : (day.note ?? T.elsewhereFallback);
        const key = `${kind}:${text}`;
        const group = groups.get(key) ?? { kind, text, days: [] };
        group.days.push(dayLabel(day.day));
        groups.set(key, group);
    }
    const all = [...groups.values()].map(group => ({
        kind: group.kind,
        text: group.text,
        days: group.days.join(', '),
    }));
    return [
        ...all.filter(item => item.kind === KPI_SHEET_DAY_KIND.error),
        ...all.filter(item => item.kind === KPI_SHEET_DAY_KIND.elsewhere),
    ];
};

/** Таблица в настройках: ссылка, «не задана» или «не разбирается». */
export type KpiSheetSpreadsheetView =
    | { kind: 'link'; url: string }
    | { kind: 'text'; text: string; problem: boolean };

export const kpiSheetSpreadsheetView = (
    settings: KpiSheetSettings,
): KpiSheetSpreadsheetView => {
    if (settings.spreadsheetUrl)
        return { kind: 'link', url: settings.spreadsheetUrl };
    const raw = settings.spreadsheetRaw.trim();
    return raw
        ? { kind: 'text', text: T.badSpreadsheet(raw), problem: true }
        : { kind: 'text', text: T.noSpreadsheet, problem: false };
};

/** Что показать в карточке и устарело ли оно. */
export interface KpiSheetShownStatus {
    status: KpiSheetStatus | null;
    /** Это прошлый удачный ответ: свежий (другой месяц) не загрузился. */
    stale: boolean;
}

/**
 * Свежий ответ; его нет (запрос месяца упал) — последний удачный ответ
 * того же портала, чтобы выбор месяца и кнопки не пропадали; чужой
 * портал прошлым ответом не подменяется.
 */
export const shownKpiSheetStatus = (
    current: KpiSheetStatus | undefined,
    lastGood: KpiSheetStatus | null,
    domain: string,
): KpiSheetShownStatus => {
    if (current) return { status: current, stale: false };
    const same =
        lastGood?.domain.trim().toLowerCase() === domain.trim().toLowerCase();
    return lastGood && same
        ? { status: lastGood, stale: true }
        : { status: null, stale: false };
};

/** Глубина ночной записи: «3 дня, по вчера». */
export const kpiSheetBackfillText = (days: number): string =>
    T.backfillLine(days, daysWord(days));
