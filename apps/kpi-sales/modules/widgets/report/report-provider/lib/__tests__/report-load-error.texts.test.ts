import { describe, expect, it } from 'vitest';
import { formatReportLoadNotice } from '../report-load-error.texts';

/*
 * Текст плашки над отчётом: что не загрузилось; упал «Пересчитать»
 * показанного периода — честно, что на экране прежний расчёт.
 */

describe('formatReportLoadNotice', () => {
    it('не загрузились звонки', () => {
        expect(
            formatReportLoadNotice([{ source: 'calling', keepsData: false }]),
        ).toBe('Не удалось загрузить: статистика звонков.');
    });

    it('не загрузились оба источника', () => {
        expect(
            formatReportLoadNotice([
                { source: 'report', keepsData: false },
                { source: 'calling', keepsData: false },
            ]),
        ).toBe('Не удалось загрузить: события и статистика звонков.');
    });

    it('упал пересчёт показанного периода — «показан прежний расчёт»', () => {
        expect(
            formatReportLoadNotice([{ source: 'report', keepsData: true }]),
        ).toBe('Не удалось пересчитать: события — показан прежний расчёт.');
    });
});
