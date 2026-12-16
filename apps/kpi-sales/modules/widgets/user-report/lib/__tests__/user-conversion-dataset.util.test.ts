import { describe, expect, it } from 'vitest';
import type { RatingDataset } from '@/modules/feature/report-rating';
import { pickUserConversionDataset } from '../user-conversion-dataset.util';

/*
 * Датасет конверсий менеджера: merged; merged без строк — фолбэк на
 * события; merged не готов (грузится или не загрузился) — пусто, а не
 * другая цепочка по одним событиям.
 */

const dataset = (name: string, rows: number): RatingDataset => ({
    actions: [{ code: name, name }],
    rows: Array.from({ length: rows }, (_, index) => ({
        userId: index + 1,
        name: `Сотрудник ${index + 1}`,
        values: {},
    })),
});

const MERGED = dataset('merged', 2);
const KPI = dataset('kpi', 2);

describe('pickUserConversionDataset', () => {
    it('merged готов — merged', () => {
        expect(pickUserConversionDataset('ready', MERGED, KPI)).toBe(MERGED);
    });

    it('merged готов, но без строк — фолбэк на события', () => {
        expect(pickUserConversionDataset('ready', dataset('merged', 0), KPI)).toBe(
            KPI,
        );
    });

    it('merged грузится — пусто', () => {
        expect(pickUserConversionDataset('pending', MERGED, KPI).rows).toEqual(
            [],
        );
    });

    it('merged не загрузился — пусто, без фолбэка на другую цепочку', () => {
        expect(pickUserConversionDataset('failed', MERGED, KPI).rows).toEqual(
            [],
        );
    });
});
