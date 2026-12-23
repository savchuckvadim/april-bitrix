import { describe, expect, it } from 'vitest';
import { resolveReportBlockView } from '../report-block-view.util';

/*
 * Своё состояние у каждого блока тела отчёта: «считаем…» (ноль нельзя),
 * «не загрузилось», «нет данных» или цифры.
 */

describe('resolveReportBlockView', () => {
    it('источник считается — «считаем…», даже если в сторе что-то есть', () => {
        expect(resolveReportBlockView('pending', false)).toBe('pending');
        expect(resolveReportBlockView('pending', true)).toBe('pending');
    });

    it('запрос упал — «не загрузилось»', () => {
        expect(resolveReportBlockView('failed', false)).toBe('failed');
    });

    it('ответ пришёл пустым — «нет данных»', () => {
        expect(resolveReportBlockView('ready', false)).toBe('empty');
    });

    it('ответ с цифрами (в том числе предварительными) — цифры', () => {
        expect(resolveReportBlockView('ready', true)).toBe('data');
    });
});
