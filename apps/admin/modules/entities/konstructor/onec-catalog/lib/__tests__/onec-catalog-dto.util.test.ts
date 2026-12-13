import { describe, expect, it } from 'vitest';
import type { OnecCatalogItemRaw } from '../../model';
import { textOrNull, toCatalogItem } from '../onec-catalog-dto.util';

describe('элемент справочника 1С из ответа orval', () => {
    it('строка остаётся строкой, число — строкой, прочее — null', () => {
        expect(textOrNull('1')).toBe('1');
        expect(textOrNull(7)).toBe('7');
        expect(textOrNull(null)).toBeNull();
        expect(textOrNull(undefined)).toBeNull();
        expect(textOrNull({})).toBeNull();
    });

    it('nullable-поля приводятся к строке или null', () => {
        // Ответ бэка: строки там, где orval описал объект — приводим как есть.
        const raw = {
            id: 'id-1',
            catalog: 'Организации',
            itemKey: 'ca374825-7afa-11e9-989e-28c63f46030b',
            guid: 'ca374825-7afa-11e9-989e-28c63f46030b',
            name: 'Гарант-Кавказ',
            inn: '1515906172',
            kpp: '151501001',
            isFolder: false,
            position: 0,
            removed: false,
        } as unknown as OnecCatalogItemRaw;

        expect(toCatalogItem(raw)).toMatchObject({
            guid: 'ca374825-7afa-11e9-989e-28c63f46030b',
            code: null,
            synonym: null,
            inn: '1515906172',
            kpp: '151501001',
        });
    });
});
