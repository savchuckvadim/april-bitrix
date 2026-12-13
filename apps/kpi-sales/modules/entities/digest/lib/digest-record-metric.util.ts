/**
 * Записи KPI, которые стоят за числом сотрудника в таблице дайджеста.
 * Правило — то же, что у счётчика бэка (digest-reduce.util.ts: applyRecord,
 * reducePlannedRecords): исход записи определяет stackOfRecord (зеркало
 * applyRecord), «На будущее» — план/перенос со сроком позже дня, «План CRM» —
 * отдельный срез plannedAtStartRecords. Записи ответа уже отобраны бэком
 * (без ответственного и дедуп-клонов там нет), поэтому число строк равно
 * числу в ячейке.
 */
import type { DigestEmployee, DigestRecord } from '../model';
import type { DigestMetricCode, DigestStackKey } from './digest-catalog';
import { stackOfRecord } from './digest-timeline.util';

/** Колонки, за которыми стоят записи KPI сотрудника. */
export const DIGEST_RECORD_METRICS = [
    'plannedAtStart',
    'worked',
    'done',
    'notHeld',
    'postponed',
    'planned',
    'plannedBeyond',
    'documents',
    'sales',
    'refusals',
] as const satisfies readonly DigestMetricCode[];

export type DigestRecordMetricCode = (typeof DIGEST_RECORD_METRICS)[number];

const RECORD_METRIC_CODES = new Set<string>(DIGEST_RECORD_METRICS);

export const isDigestRecordMetric = (
    code: DigestMetricCode,
): code is DigestRecordMetricCode => RECORD_METRIC_CODES.has(code);

/** Колонка → исходы записи, которые она считает. */
const STACKS_OF_METRIC: Record<
    Exclude<DigestRecordMetricCode, 'plannedAtStart' | 'plannedBeyond'>,
    readonly DigestStackKey[]
> = {
    worked: ['done', 'notHeld', 'postponed'],
    done: ['done'],
    notHeld: ['notHeld'],
    postponed: ['postponed'],
    planned: ['planned'],
    documents: ['documents'],
    sales: ['sales'],
    refusals: ['refusals'],
};

/** План и перенос создают следующий шаг — у них есть срок. */
const PLAN_STACKS: readonly DigestStackKey[] = ['planned', 'postponed'];

/** Срок плана позже дня (сравнение строк YYYY-MM-DD, как на бэке). */
export const isPlannedBeyondDay = (planDate: string | null, date: string): boolean =>
    !!planDate && planDate.slice(0, 10) > date;

const hasStack = (record: DigestRecord, stacks: readonly DigestStackKey[]): boolean => {
    const stack = stackOfRecord(record);
    return stack !== null && stacks.includes(stack);
};

/** Записи сотрудника за числом колонки (день — YYYY-MM-DD). */
export const recordsOfMetric = (
    employee: DigestEmployee,
    code: DigestRecordMetricCode,
    date: string,
): DigestRecord[] => {
    if (code === 'plannedAtStart') return employee.plannedAtStartRecords;
    if (code === 'plannedBeyond') {
        return employee.records.filter(
            record => hasStack(record, PLAN_STACKS) && isPlannedBeyondDay(record.planDate, date),
        );
    }
    const stacks = STACKS_OF_METRIC[code];
    return employee.records.filter(record => hasStack(record, stacks));
};
