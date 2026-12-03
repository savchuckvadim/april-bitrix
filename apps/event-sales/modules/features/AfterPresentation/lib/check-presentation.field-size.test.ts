import { describe, expect, it } from 'vitest';
import { REPORT_FIELD_ROWS } from '../data/presentation-report.layout';
import {
    reportFieldHeightStyle,
    reportFieldStartRows,
} from './check-presentation.field-size';

/**
 * Поля отчёта стартуют низкими («чтоб не отпугивало»): две строки, у пункта
 * с несколькими вопросами — по числу вопросов в плейсхолдере, не выше трёх.
 */
describe('стартовая высота поля пункта', () => {
    it.each([
        [0, 2],
        [1, 2],
        [2, 2],
        [3, 3],
        [5, 3],
    ])('вопросов %i → строк %i', (count, rows) => {
        const questions = Array.from({ length: count }, (_, i) => `в${i}`);

        expect(reportFieldStartRows(questions)).toBe(rows);
    });

    it('пределы — в строках поля: низ по старту, потолок общий', () => {
        expect(reportFieldHeightStyle(2)).toEqual({
            minHeight: 'calc(2lh + 1rem + 2px)',
            maxHeight: `calc(${REPORT_FIELD_ROWS.max}lh + 1rem + 2px)`,
        });
    });
});
