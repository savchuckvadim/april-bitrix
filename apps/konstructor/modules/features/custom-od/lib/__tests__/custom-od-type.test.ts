import { describe, expect, it } from 'vitest';
import oldInit from '@/modules/entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '@/modules/entities/catalog';
import { initialCustomType } from '../custom-od-type.util';

/** X-ОД не обходит общий вид доступа набора: вид берётся только из доступных товару */
const catalog = catalogFromOldInit(oldInit);

describe('вид X-ОД при открытии ввода', () => {
    it('вид текущей поставки доступен: он', () => {
        expect(initialCustomType(catalog.supplies.byCode['proxima_2']!, ['internet', 'proxima'])).toBe('proxima');
    });

    it('товару доступен только вид ведущего: он, даже если текущая поставка другого вида (старая сделка)', () => {
        expect(initialCustomType(catalog.supplies.byCode['proxima_2']!, ['internet'])).toBe('internet');
    });

    it('текущей поставки нет: первый доступный вид', () => {
        expect(initialCustomType(null, ['proxima'])).toBe('proxima');
    });
});
