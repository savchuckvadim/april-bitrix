import { describe, expect, it } from 'vitest';
import { pickerDescription } from '../picker-description.util';

describe('подпись под заголовком выбора варианта', () => {
    it('список загружен: сколько вариантов у сделки', () => {
        expect(pickerDescription('ready', 2)).toContain('вариантов: 2');
        expect(pickerDescription('idle', 0)).toContain('вариантов: 0');
    });

    it('список перечитывается, прежний на экране: число остаётся', () => {
        expect(pickerDescription('loading', 2)).toContain('вариантов: 2');
    });

    it('списка нет: числа вариантов в подписи тоже нет', () => {
        expect(pickerDescription('loading', 0)).toBe('Список вариантов загружается.');
        expect(pickerDescription('error', 0)).toBe('Список вариантов не загрузился.');
    });
});
