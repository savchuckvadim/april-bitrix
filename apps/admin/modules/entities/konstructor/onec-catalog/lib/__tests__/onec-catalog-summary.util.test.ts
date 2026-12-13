import { describe, expect, it } from 'vitest';
import type { OnecCatalogSummary } from '../../model';
import { ONEC_CATALOG_KEYS } from '../onec-catalog.consts';
import {
    catalogOptions,
    isKnownCatalog,
    sortCatalogSummary,
    summaryTotal,
} from '../onec-catalog-summary.util';

const row = (catalog: string, total = 1, removed = 0, folders = 0): OnecCatalogSummary => ({
    catalog,
    total,
    removed,
    folders,
});

describe('справочники 1С: сводка', () => {
    it('в списке выгрузки все 15 ключей бухгалтера без повторов', () => {
        expect(ONEC_CATALOG_KEYS).toHaveLength(15);
        expect(new Set(ONEC_CATALOG_KEYS).size).toBe(15);
    });

    it('сортирует в порядке выгрузки, незнакомые ключи — в конце по алфавиту', () => {
        const sorted = sortCatalogSummary([
            row('ВидДоговора'),
            row('Яблоки'),
            row('Комплекты'),
            row('Апельсины'),
            row('носитель'),
        ]);
        expect(sorted.map(item => item.catalog)).toEqual([
            'Комплекты',
            'носитель',
            'ВидДоговора',
            'Апельсины',
            'Яблоки',
        ]);
    });

    it('не трогает исходный массив', () => {
        const rows = [row('ВидДоговора'), row('Комплекты')];
        sortCatalogSummary(rows);
        expect(rows.map(item => item.catalog)).toEqual(['ВидДоговора', 'Комплекты']);
    });

    it('узнаёт ключи выгрузки', () => {
        expect(isKnownCatalog('Блоки_проф')).toBe(true);
        expect(isKnownCatalog('Прочее')).toBe(false);
    });

    it('считает записи вместе с удалёнными и строит варианты выбора', () => {
        const rows = [row('Комплекты', 63, 2), row('Менеджер', 44)];
        expect(summaryTotal(rows)).toBe(107);
        expect(catalogOptions(rows)).toEqual([
            { value: 'Комплекты', label: 'Комплекты' },
            { value: 'Менеджер', label: 'Менеджер' },
        ]);
    });
});
