import { describe, expect, it } from 'vitest';
import { REPORT_FIELD_ROWS } from '../data/presentation-report.layout';
import {
    reportFieldHeightStyle,
    reportFieldStartRows,
} from './check-presentation.field-size';

/**
 * Компактная форма (10.12.2026): поле начинается с одной строки и растёт по
 * содержимому, «О чём договорились» — минимум две строки.
 */
describe('стартовая высота поля пункта', () => {
    it.each([
        ['op_xvost_offered', 1],
        ['op_5k_competitor', 1],
        ['op_pres_company_plan', 1],
        ['op_xvost_decision_way', 2],
    ])('%s → строк %i', (code, rows) => {
        expect(reportFieldStartRows(code)).toBe(rows);
    });

    it('пределы — в строках поля: низ по старту, потолок общий', () => {
        expect(reportFieldHeightStyle(2)).toEqual({
            minHeight: 'calc(2lh + 1rem + 2px)',
            maxHeight: `calc(${REPORT_FIELD_ROWS.max}lh + 1rem + 2px)`,
        });
    });
});
