import { describe, expect, it } from 'vitest';
import {
    DIGEST_PENDING_TEXT,
    buildDigestAverages,
    buildDigestRows,
} from '@/modules/entities/digest';
import {
    digestReport,
    partialAfterBase,
} from '@/modules/entities/digest/__tests__/digest-report.fixture';
import { buildComparison, buildRatingBoards, formatAllAverage } from '../ratings.util';

/**
 * «Рейтинг» во время частей: «Ø все» счётчиков ждёт задачи («…»), а не
 * показывает «—» или другое число; после задач — то же число, что в итоге.
 */
describe('рейтинг: «Ø все», пока считаются задачи', () => {
    const partial = partialAfterBase();
    const rows = buildDigestRows(partial.employees);
    const averages = buildDigestAverages(rows, [], partial.summary, true);

    it('доски: счётчик — «…», доля и звонки — без ожидания', () => {
        const boards = buildRatingBoards(rows, averages);
        const done = boards.find(board => board.def.code === 'done')!;
        const rate = boards.find(board => board.def.code === 'resultRate')!;
        const calls = boards.find(board => board.def.code === 'callsCount')!;

        expect(done.avgAllPending).toBe(true);
        expect(formatAllAverage(done.avgAll, done.avgAllPending, done.def.kind)).toBe(
            DIGEST_PENDING_TEXT,
        );
        expect(rate.avgAllPending).toBe(false);
        expect(calls.avgAllPending).toBe(false);
        // Ø выборки от задач не зависит — считается сразу.
        expect(done.avgSelection).toBe(3);
    });

    it('сравнение сотрудника: Ø все счётчика — «…»', () => {
        const comparison = buildComparison(rows[0]!, averages, []);
        const done = comparison?.items.find(item => item.code === 'done');
        expect(done?.allPending).toBe(true);
        expect(done?.all).toBeNull();
    });

    it('задачи пришли — «Ø все» число, как в итоге', () => {
        const final = digestReport();
        const finalRows = buildDigestRows(final.employees);
        const finalAverages = buildDigestAverages(finalRows, [], final.summary, false);
        const done = buildRatingBoards(finalRows, finalAverages).find(
            board => board.def.code === 'done',
        )!;
        expect(done.avgAllPending).toBe(false);
        // 6 «сделано» на 3 сотрудника состава сводки.
        expect(done.avgAll).toBe(2);
        expect(formatAllAverage(done.avgAll, false, done.def.kind)).toBe('2');
    });
});
