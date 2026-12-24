import { describe, expect, it } from 'vitest';
import { dataImportRouteQuery, parseDataImportRoute } from '../lib/data-import-route';

const parse = (query: string) => parseDataImportRoute(new URLSearchParams(query));

describe('разбор адреса раздела', () => {
    it('без параметров — список, ?new=1 — новая загрузка', () => {
        expect(parse('')).toEqual({ screen: 'list' });
        expect(parse('new=1')).toEqual({ screen: 'new' });
        expect(parse('new=0')).toEqual({ screen: 'list' });
    });

    it('открытая загрузка и шаг; старая ссылка без шага', () => {
        expect(parse('import=a1&step=write')).toEqual({ screen: 'current', importId: 'a1', step: 'write' });
        expect(parse('import=a1')).toEqual({ screen: 'current', importId: 'a1', step: null });
    });

    it('незнакомый шаг не учитываем, import важнее new', () => {
        expect(parse('import=a1&step=zzz')).toEqual({ screen: 'current', importId: 'a1', step: null });
        expect(parse('new=1&import=a1')).toEqual({ screen: 'current', importId: 'a1', step: null });
    });

    it('смена экрана сохраняет посторонние параметры', () => {
        expect(dataImportRouteQuery('x=1&import=a1&step=file', { screen: 'list' })).toBe('x=1');
        expect(dataImportRouteQuery('x=1&import=a1', { screen: 'new' })).toBe('x=1&new=1');
        expect(
            dataImportRouteQuery('new=1&x=1', { screen: 'current', importId: 'b2', step: 'duplicates' }),
        ).toBe('x=1&import=b2&step=duplicates');
    });
});
