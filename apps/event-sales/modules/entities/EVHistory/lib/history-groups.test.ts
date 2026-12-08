import { describe, expect, it } from 'vitest';
import type {
    EVHistoryGroupState,
    EVHistoryRecord,
} from '../model/history-record.type';
import { buildHistoryEntityGroups } from './history-groups';

const record = (id: number, dateTs: number | null): EVHistoryRecord =>
    ({ id, dateTs, title: `#${id}` }) as EVHistoryRecord;

const group = (
    value: string,
    ids: number[],
    next: number | null = null,
): EVHistoryGroupState =>
    ({
        binding: { value },
        ids,
        next,
        total: ids.length,
        isLoadingMore: false,
    }) as unknown as EVHistoryGroupState;

const records: Record<number, EVHistoryRecord> = {
    1: record(1, 1_000),
    2: record(2, 3_000),
    3: record(3, 2_000),
    4: record(4, null),
};

describe('история «по сущностям»', () => {
    it('внутри группы свежие сверху, запись без даты — внизу', () => {
        const [first] = buildHistoryEntityGroups(
            [group('CO_1', [1, 4, 2, 3])],
            records,
        );
        expect(first?.records.map(r => r.id)).toEqual([2, 3, 1, 4]);
    });

    it('запись из группы выше не повторяется, считается скрытой', () => {
        const [, second] = buildHistoryEntityGroups(
            [group('CO_1', [1, 2]), group('D_5', [2, 3])],
            records,
        );
        expect(second?.records.map(r => r.id)).toEqual([3]);
        expect(second?.hiddenDuplicates).toBe(1);
    });

    it('пустая группа остаётся, только если есть что догрузить', () => {
        const result = buildHistoryEntityGroups(
            [group('CO_1', [1]), group('D_5', [1]), group('L_7', [], 50)],
            records,
        );
        expect(result.map(item => item.group.binding.value)).toEqual([
            'CO_1',
            'L_7',
        ]);
    });
});
