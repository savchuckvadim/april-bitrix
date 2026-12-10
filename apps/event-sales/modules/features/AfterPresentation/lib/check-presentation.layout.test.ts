import { describe, expect, it } from 'vitest';
import { checkPresentationData } from '../data/check-presentation';
import { REPORT_SLOT } from '../data/presentation-report.layout';
import type { CheckPresentationItem } from '../type/check-presentation-type';
import {
    buildReportLayout,
    type ReportCell,
} from './check-presentation.layout';
import { moreFieldsSummary } from './check-presentation.more';

/**
 * Компактная раскладка (10.12.2026): два зеркальных блока сверху,
 * обязательные ряды ниже, необязательные — под «Ещё».
 */
const cellName = (cell: ReportCell | null): string | null => {
    if (!cell) return null;
    return cell.kind === 'item' ? cell.item.code : cell.slot;
};

describe('buildReportLayout', () => {
    const layout = buildReportLayout(checkPresentationData);

    it('верхние блоки — строки друг напротив друга', () => {
        expect(
            layout.top.map(row => [cellName(row.left), cellName(row.right)]),
        ).toEqual([
            ['op_pres_interlocutor_post', REPORT_SLOT.concurents],
            ['op_xvost_desire', 'op_5k_competitor'],
            ['op_sale_date_prognoz', REPORT_SLOT.concurentDates],
        ]);
    });

    it('обязательные ряды: пара, затем одиночные во всю ширину', () => {
        expect(layout.main.map(row => row.map(item => item.code))).toEqual([
            ['op_xvost_offered', 'op_xvost_price_reaction'],
            ['op_xvost_decision_process'],
            ['op_xvost_decision_way'],
        ]);
    });

    it('под «Ещё» — необязательные вне верхних блоков', () => {
        expect(layout.more.map(item => item.code)).toEqual([
            'op_pres_company_plan',
        ]);
    });

    it('каждый пункт формы стоит ровно в одном месте', () => {
        const placed = [...layout.top.flatMap(row => [row.left, row.right])]
            .filter(
                (cell): cell is Extract<ReportCell, { kind: 'item' }> =>
                    cell?.kind === 'item',
            )
            .map(cell => cell.item.code)
            .concat(layout.main.flat().map(item => item.code))
            .concat(layout.more.map(item => item.code));

        expect([...placed].sort()).toEqual(
            checkPresentationData.map(item => item.code).sort(),
        );
    });

    it('пункта нет на портале — ячейка пустеет, соседи на месте', () => {
        const without = buildReportLayout(
            checkPresentationData.filter(
                item => item.code !== 'op_pres_interlocutor_post',
            ),
        );
        expect(cellName(without.top[0]?.left ?? null)).toBeNull();
        expect(cellName(without.top[0]?.right ?? null)).toBe(
            REPORT_SLOT.concurents,
        );
    });

    it('неизвестный пункт не теряется: обязательный — рядом, необязательный — под «Ещё»', () => {
        const extra = (
            code: string,
            required: boolean,
        ): CheckPresentationItem => ({
            ...checkPresentationData[0]!,
            id: code,
            code,
            required,
            order: 99,
        });
        const result = buildReportLayout([
            ...checkPresentationData,
            extra('x_required', true),
            extra('x_optional', false),
        ]);
        expect(result.main.at(-1)?.map(item => item.code)).toEqual([
            'x_required',
        ]);
        expect(result.more.map(item => item.code)).toContain('x_optional');
    });
});

describe('moreFieldsSummary', () => {
    it.each([
        [1, 0, 'Ещё 1 поле'],
        [2, 0, 'Ещё 2 поля'],
        [2, 1, 'Ещё 2 поля · заполнено 1'],
        [5, 2, 'Ещё 5 полей · заполнено 2'],
        [11, 0, 'Ещё 11 полей'],
    ])('%i полей, заполнено %i → «%s»', (total, filled, text) => {
        expect(moreFieldsSummary(total, filled)).toBe(text);
    });
});
