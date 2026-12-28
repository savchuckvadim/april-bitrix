import type { RTableAction, RTableRow } from '@workspace/april-ui';
import type { AirtimeReport } from '@/modules/entities/airtime/model';
import {
    formatMinutesClock,
    secondsToMinutes,
} from '@/modules/entities/airtime/lib/airtime-format.util';
import type { TeamAirtimeStatus } from '@/modules/entities/airtime/model/airtime.selectors';
import { AIRTIME_COLUMN_CODE } from '@/modules/shared/lib/airtime-column.const';
import { isCallingBucketId } from '@/modules/shared/lib/indicator-labels';

/**
 * Колонка «Эфирное время» объединённого отчёта (настройка портала
 * airtimeMerged): часы и минуты разговоров сотрудника за период, сразу
 * после звонков. Данные — готовый отчёт эфирного времени команды; в ячейке
 * минуты (для планов, CSV и Excel), на экране — «1:30».
 */
export const AIRTIME_COLUMN_TEXT = {
    name: 'Эфирное время',
    /** Excel и CSV: там число минут. */
    minutesName: 'Эфирное время, мин',
    headerHint: 'Время разговоров за период, часы:минуты',
    pending: { display: '…', hint: 'Считаем эфирное время по звонкам' },
    failed: {
        display: '—',
        hint: 'Эфирное время не загрузилось. Нажмите «Пересчитать» в блоке «Эфирное время».',
    },
} as const;

/** Данные колонки: минуты по сотрудникам; не готовы — почему. */
export interface AirtimeColumnData {
    status: Exclude<TeamAirtimeStatus, 'idle'>;
    minutesByUser: ReadonlyMap<number, number>;
}

/** Ещё не спрашивали — то же, что «считается»: запрос уходит вместе с показом. */
export const buildAirtimeColumnData = (
    status: TeamAirtimeStatus,
    report: AirtimeReport | null,
): AirtimeColumnData => ({
    status: status === 'idle' ? 'pending' : status,
    minutesByUser: new Map(
        status === 'ready'
            ? (report?.users ?? []).map((row): [number, number] => [
                  Number(row.user.ID),
                  secondsToMinutes(row.airtimeSeconds),
              ])
            : [],
    ),
});

/** Минуты сотрудника; звонков за период не было — ноль. */
const minutesOf = (data: AirtimeColumnData, userId: number | undefined): number =>
    userId === undefined ? 0 : (data.minutesByUser.get(userId) ?? 0);

const airtimeColumn = (
    status: AirtimeColumnData['status'],
    minutes: number,
): RTableAction => {
    const column = {
        code: AIRTIME_COLUMN_CODE,
        name: AIRTIME_COLUMN_TEXT.name,
        headerHint: AIRTIME_COLUMN_TEXT.headerHint,
    };
    if (status === 'ready') {
        return { ...column, value: minutes, display: formatMinutesClock(minutes) };
    }
    const { display, hint } = AIRTIME_COLUMN_TEXT[status];
    return { ...column, value: 0, display, tooltip: hint };
};

/** Вставка после последней колонки звонков; звонков нет — первой. */
export const insertAfterCallings = <T>(
    columns: readonly T[],
    codeOf: (column: T) => string | undefined,
    column: T,
): T[] => {
    const at =
        columns.reduce((last, item, index) => {
            const code = codeOf(item);
            return code !== undefined && isCallingBucketId(code) ? index : last;
        }, -1) + 1;
    return [...columns.slice(0, at), column, ...columns.slice(at)];
};

/** Строки таблицы с колонкой эфирного времени; входные строки не меняются. */
export const withAirtimeTableColumn = (
    rows: readonly RTableRow[],
    data: AirtimeColumnData,
): RTableRow[] =>
    rows.map(row => ({
        ...row,
        actions: insertAfterCallings(
            row.actions,
            action => action.code,
            airtimeColumn(data.status, minutesOf(data, row.id)),
        ),
    }));

/** Итог: сумма минут сотрудников таблицы. */
export const withAirtimeTotalColumn = (
    columns: readonly RTableAction[],
    userIds: readonly number[],
    data: AirtimeColumnData,
): RTableAction[] =>
    insertAfterCallings(
        columns,
        column => column.code,
        airtimeColumn(
            data.status,
            [...new Set(userIds)].reduce(
                (sum, userId) => sum + minutesOf(data, userId),
                0,
            ),
        ),
    );

/**
 * Строки CSV: та же колонка с числом минут. Данные не готовы — колонки нет:
 * нули в файле читались бы как «не звонил».
 */
export const withAirtimeCsvColumn = (
    rows: readonly RTableRow[],
    data: AirtimeColumnData,
): RTableRow[] =>
    data.status === 'ready'
        ? withAirtimeTableColumn(rows, data).map(row => ({
              ...row,
              actions: row.actions.map(action =>
                  action.code === AIRTIME_COLUMN_CODE
                      ? { ...action, name: AIRTIME_COLUMN_TEXT.minutesName }
                      : action,
              ),
          }))
        : [...rows];
