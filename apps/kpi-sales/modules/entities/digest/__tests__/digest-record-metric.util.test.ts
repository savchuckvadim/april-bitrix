import { describe, expect, it } from 'vitest';
import type { DigestEmployee, DigestRecord } from '../model';
import {
    DIGEST_RECORD_METRICS,
    isDigestRecordMetric,
    isPlannedBeyondDay,
    recordsOfMetric,
} from '../lib/digest-record-metric.util';

const DAY = '2026-12-11';

let seq = 0;
const record = (
    typeCode: string | null,
    actionCode: string | null,
    planDate: string | null = null,
): DigestRecord => {
    seq += 1;
    return {
        id: String(seq),
        userId: 7,
        typeCode,
        typeName: null,
        actionCode,
        actionName: null,
        eventDate: `${DAY} 10:${String(seq).padStart(2, '0')}:00`,
        planDate,
        resultCode: null,
        noresultReason: null,
        comment: '',
        name: `Запись ${seq}`,
        crmRefs: [],
        companyId: null,
    };
};

const count = () => ({ total: 0, byType: {} });

const employee = (records: DigestRecord[], planned: DigestRecord[] = []): DigestEmployee => ({
    userId: 7,
    name: 'Сотр',
    plannedAtStart: count(),
    planned: count(),
    plannedBeyond: count(),
    done: count(),
    notHeld: count(),
    postponed: count(),
    expired: count(),
    documents: count(),
    sales: 0,
    refusals: 0,
    noresultReasons: {},
    calls: null,
    records,
    plannedAtStartRecords: planned,
});

/** День сотрудника: по одной-две записи на каждый исход. */
const fixture = () => {
    const records = [
        record('xo', 'done'),
        record('presentation', 'done'),
        record('xo', 'act_noresult_fail'),
        record('xo', 'pound', `${DAY} 18:00:00`),
        record('xo', 'pound', '2026-12-12 10:00:00'),
        record('call', 'plan', '2026-12-15 11:00:00'),
        record('call', 'plan', `${DAY} 16:00:00`),
        record('ev_offer', 'act_send'),
        record('ev_offer', 'plan', '2026-12-20 10:00:00'),
        record('ev_success', 'done'),
        record('ev_success', 'plan', '2026-12-20 10:00:00'),
        record('ev_fail', 'done'),
        record('xo', 'expired'),
    ];
    const planned = [record('xo', 'plan', `${DAY} 09:30:00`), record('xo', 'pound', `${DAY} 12:00:00`)];
    return employee(records, planned);
};

const ids = (records: readonly DigestRecord[]) => records.map(item => item.name);

describe('recordsOfMetric — записи за числом тем же правилом, что счётчик бэка', () => {
    const emp = fixture();

    it('«Состоялось» — действие «состоялся» у обычных типов (не продажа/отказ)', () => {
        expect(recordsOfMetric(emp, 'done', DAY)).toHaveLength(2);
    });

    it('«Не состоялось», «Перенос», «Новые планы»', () => {
        expect(recordsOfMetric(emp, 'notHeld', DAY)).toHaveLength(1);
        expect(recordsOfMetric(emp, 'postponed', DAY)).toHaveLength(2);
        // план документа и план продажи — не «новые планы» (как на бэке)
        expect(recordsOfMetric(emp, 'planned', DAY)).toHaveLength(2);
    });

    it('«Отработано» = состоялось + не состоялось + перенос', () => {
        expect(recordsOfMetric(emp, 'worked', DAY)).toHaveLength(5);
    });

    it('«На будущее» — план и перенос со сроком позже дня', () => {
        const beyond = recordsOfMetric(emp, 'plannedBeyond', DAY);
        expect(beyond).toHaveLength(2);
        expect(beyond.every(item => (item.planDate ?? '').slice(0, 10) > DAY)).toBe(true);
    });

    it('«Док.» — отправка документа; «Продажи»/«Отказы» — «состоялся» у итоговых типов', () => {
        expect(recordsOfMetric(emp, 'documents', DAY)).toHaveLength(1);
        expect(recordsOfMetric(emp, 'sales', DAY)).toHaveLength(1);
        expect(recordsOfMetric(emp, 'refusals', DAY)).toHaveLength(1);
    });

    it('«План CRM» — срез plannedAtStartRecords как есть', () => {
        expect(ids(recordsOfMetric(emp, 'plannedAtStart', DAY))).toEqual(
            ids(emp.plannedAtStartRecords),
        );
    });

    it('«просрочено» (expired) никуда не попадает', () => {
        const all = DIGEST_RECORD_METRICS.filter(code => code !== 'plannedAtStart').flatMap(
            code => recordsOfMetric(emp, code, DAY),
        );
        expect(all.some(item => item.actionCode === 'expired')).toBe(false);
    });
});

describe('isPlannedBeyondDay / isDigestRecordMetric', () => {
    it('срок позже дня — по дате, не по времени', () => {
        expect(isPlannedBeyondDay('2026-12-12 00:00:00', DAY)).toBe(true);
        expect(isPlannedBeyondDay(`${DAY} 23:59:00`, DAY)).toBe(false);
        expect(isPlannedBeyondDay(null, DAY)).toBe(false);
    });

    it('проценты, звонки и задачи — не записи KPI', () => {
        expect(isDigestRecordMetric('done')).toBe(true);
        expect(isDigestRecordMetric('resultRate')).toBe(false);
        expect(isDigestRecordMetric('callsCount')).toBe(false);
        expect(isDigestRecordMetric('tasksEver')).toBe(false);
    });
});
