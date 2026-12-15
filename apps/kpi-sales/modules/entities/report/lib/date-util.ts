import { addDays, format, isValid, parse, parseISO } from 'date-fns';
import {
    IFilterResponse,
    EReportDateMode,
    ReportDateType,
    ReportDate,
    ReportPeriod,
} from '../model/types/report/report-type';
import type { AppDispatch } from '@/modules/app/model/store';
// Прямой путь до слайса, а не барель `../model`: барель исполняется как
// side-effect и в цикле отдаёт неинициализированный неймспейс.
import { reportActions } from '../model/report-slice';
import {
    isQuickPeriodMode,
    parseAnchor,
    quickPeriodDates,
    switchPeriodMode,
    toIsoDay,
} from './quick-period.util';

/**
 * Даты периода режима: день, неделя (с понедельника) и месяц — тот, в
 * который попадает опорная дата (по умолчанию сегодня, см.
 * quick-period.util); у диапазона по умолчанию — текущая неделя.
 */
export const getDatesByMode = (
    mode: EReportDateMode,
    anchor: Date = new Date(),
): {
    from: string;
    to: string;
} =>
    quickPeriodDates(
        isQuickPeriodMode(mode) ? mode : EReportDateMode.WEEK,
        anchor,
    );

/**
 * Записать одну дату периода (мутирует `target` — для immer-редьюсеров):
 * значение нормализуется в yyyy-MM-dd, пустая или нераспознанная дата
 * игнорируется (прежняя остаётся). Режим периода не меняется.
 */
export const writePeriodDate = (
    target: ReportPeriod,
    typeOfDate: ReportDateType,
    value: string,
): void => {
    const date = normalizeToISO(value);

    if (date) {
        target[typeOfDate] = date;
    }
};

/**
 * Записать режим периода (мутирует `target` — для immer-редьюсеров): обе
 * даты пересчитываются по режиму (см. getDatesByMode). Опорная дата
 * быстрого периода (yyyy-MM-dd) — период, в который она попадает, и она
 * запоминается; не задана или нераспознана — текущий период без неё.
 */
export const writePeriodMode = (
    target: ReportPeriod,
    mode: EReportDateMode,
    anchor?: string,
): void => {
    const anchorDate = isQuickPeriodMode(mode) ? parseAnchor(anchor) : null;
    const { from, to } = getDatesByMode(mode, anchorDate ?? new Date());
    target[ReportDateType.FROM] = from;
    target[ReportDateType.TO] = to;
    target.mode = mode;
    if (anchorDate) {
        target.anchor = toIsoDay(anchorDate);
    } else {
        delete target.anchor;
    }
};

/**
 * Сменить режим периода, сохранив показанный период (мутирует `target`):
 * день / неделя / месяц — тот, куда попадает опорная дата показанного
 * (см. switchPeriodMode); «Диапазон» — те же даты. Диапазон без дат —
 * как writePeriodMode (текущая неделя).
 */
export const writeSwitchedPeriodMode = (
    target: ReportPeriod,
    mode: EReportDateMode,
): void => {
    const next = switchPeriodMode(target, mode, new Date());
    if (isQuickPeriodMode(mode)) {
        writePeriodMode(target, mode, next.anchor);
        return;
    }
    if (!next[ReportDateType.FROM] || !next[ReportDateType.TO]) {
        writePeriodMode(target, mode);
        return;
    }
    target.mode = mode;
    delete target.anchor;
};

export const getDatesByRememberFilter = (
    filter: IFilterResponse,
): {
    from: string;
    to: string;
    isMode: boolean;
} => {
    if (!filter.dates) {
        return {
            from: '',
            to: '',
            isMode: false,
        };
    }
    const comeFrom = filter.dates?.[ReportDateType.FROM];
    const comeTo = filter.dates?.[ReportDateType.TO];
    const targetModes = [
        EReportDateMode.TODAY,
        EReportDateMode.WEEK,
        EReportDateMode.MONTH,
    ];
    const isMode =
        targetModes.includes(comeFrom as EReportDateMode) ||
        targetModes.includes(comeTo as EReportDateMode);

    const result = {
        from: comeFrom,
        to: comeTo,
        isMode: isMode,
    };
    if (isMode) {
        const { from, to } = getDatesByMode(comeFrom as EReportDateMode);
        result.from = from;
        result.to = to;
    }
    return result;
};

export const modifyDateToReportRequest = (
    from: string,
    to: string,
): {
    from: string;
    to: string;
} => {
    const parseDateFrom = parseISO(from);
    const parseDateTo = parseISO(to);
    const dateFrom = format(parseDateFrom, 'dd.MM.yyyy');
    const modifiedDateTo = addDays(parseDateTo, 1);
    const dateTo = format(modifiedDateTo, 'dd.MM.yyyy');

    return {
        from: dateFrom,
        to: dateTo,
    };
};

export const reportDateRequestFlow = (
    dispatch: AppDispatch,
    isFirstLoad: boolean,
    savedFilterData: IFilterResponse | null,
    stateReportDate: ReportDate,
): {
    from: string;
    to: string;
} => {
    let date = { ...stateReportDate };
    if (isFirstLoad && savedFilterData && savedFilterData.dates) {
        const { isMode, from, to } = getDatesByRememberFilter(savedFilterData);

        if (isMode) {
            dispatch(
                reportActions.setChangedDateMode({
                    mode: savedFilterData.dates[
                        ReportDateType.FROM
                    ] as EReportDateMode,
                }),
            );
        } else {
            dispatch(
                reportActions.setChangedDate({
                    typeOfDate: ReportDateType.FROM,
                    value: savedFilterData.dates[ReportDateType.FROM],
                }),
            );
            dispatch(
                reportActions.setChangedDate({
                    typeOfDate: ReportDateType.TO,
                    value: savedFilterData.dates[ReportDateType.TO],
                }),
            );
        }

        if (isFirstLoad && savedFilterData && savedFilterData.dates) {
            if (isMode) {
                date[ReportDateType.FROM] = from;
                date[ReportDateType.TO] = to;
            } else {
                date[ReportDateType.FROM] = normalizeToISO(
                    savedFilterData.dates[ReportDateType.FROM],
                ) as string;
                date[ReportDateType.TO] = normalizeToISO(
                    savedFilterData.dates[ReportDateType.TO],
                ) as string;
            }
        }
    }
    return modifyDateToReportRequest(
        date[ReportDateType.FROM],
        date[ReportDateType.TO],
    );
};

export const normalizeToISO = (date: string): string => {
    let parsed = parseISO(date);

    if (!isValid(parsed)) {
        parsed = parse(date, 'dd.MM.yyyy', new Date());
    }

    return isValid(parsed) ? format(parsed, 'yyyy-MM-dd') : '';
};
