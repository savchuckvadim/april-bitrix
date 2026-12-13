import { describe, expect, it } from 'vitest';
import type { OnecCatalogItemRaw, OnecMappingRowRaw } from '../../model';
import { toMappingRow, toPickItem } from '../onec-mapping-dto.util';

describe('соответствия 1С из ответа orval', () => {
    it('строка: nullable-строки приводятся, пустые источник и подсказка — null', () => {
        // Так отвечает бэк: строки там, где orval описал объект.
        const raw = {
            entityType: 'provider',
            entityCode: '12',
            entityName: 'ООО «Гарант-Кавказ»',
            hint: 'ИНН 1515906172',
            cells: [
                {
                    catalog: 'Организации',
                    current: {
                        catalog: 'Организации',
                        itemKey: 'ca37',
                        guid: 'ca37',
                        code: null,
                        name: 'Гарант-Кавказ',
                        removed: false,
                    },
                    source: 'auto',
                },
            ],
        } as unknown as OnecMappingRowRaw;

        expect(toMappingRow(raw)).toEqual({
            entityType: 'provider',
            entityCode: '12',
            entityName: 'ООО «Гарант-Кавказ»',
            hint: 'ИНН 1515906172',
            cells: [
                {
                    catalog: 'Организации',
                    current: {
                        catalog: 'Организации',
                        itemKey: 'ca37',
                        guid: 'ca37',
                        code: null,
                        name: 'Гарант-Кавказ',
                        removed: false,
                    },
                    source: 'auto',
                    suggestion: null,
                },
            ],
        });
    });

    it('элемент для выбора помнит, что он папка', () => {
        const raw = {
            id: 'id',
            catalog: 'носитель',
            itemKey: '19cc',
            guid: '19cc',
            code: '11',
            name: 'Обычный',
            isFolder: true,
            position: 0,
            removed: false,
        } as unknown as OnecCatalogItemRaw;
        expect(toPickItem(raw)).toEqual({
            catalog: 'носитель',
            itemKey: '19cc',
            guid: '19cc',
            code: '11',
            name: 'Обычный',
            removed: false,
            isFolder: true,
        });
    });
});
