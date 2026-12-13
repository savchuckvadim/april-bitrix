import { describe, expect, it } from 'vitest';
import type { OnecMappingEntityType } from '../../model';
import { ONEC_MAPPING_TABS, ONEC_MAPPING_TARGETS, SINGLE_SLOT } from '../onec-mapping.consts';
import { cellOf, columnCatalogs, mappingColumns } from '../onec-mapping-columns.util';
import { cell, row } from './onec-mapping.fixture';

const ENTITY_TYPES: OnecMappingEntityType[] = [
    'complect',
    'supply',
    'infoblock',
    'provider',
    'manager',
    'contract_kind',
];

describe('соответствия 1С: вкладки и колонки', () => {
    it('у каждого типа сущности есть вкладка и справочники', () => {
        expect(ONEC_MAPPING_TABS.map(tab => tab.type).sort()).toEqual([...ENTITY_TYPES].sort());
        for (const type of ENTITY_TYPES) {
            expect(ONEC_MAPPING_TARGETS[type].length).toBeGreaterThan(0);
        }
    });

    it('у поставки четыре колонки — по справочнику', () => {
        expect(mappingColumns('supply').map(column => column.slot)).toEqual([
            'носитель',
            'размещение',
            'доставка',
            'периодичность',
        ]);
    });

    it('у блока одна колонка с выбором из четырёх справочников блоков', () => {
        const columns = mappingColumns('infoblock');
        expect(columns).toHaveLength(1);
        expect(columns[0]?.slot).toBe(SINGLE_SLOT);
        expect(columns[0]?.catalogs).toEqual(['БлокиБол', 'Блоки_мал', 'Блоки_друг', 'Блоки_проф']);
        expect(columnCatalogs(columns)).toHaveLength(4);
    });

    it('ячейка колонки: по справочнику, у общего слота — единственная ячейка', () => {
        const supply = row('internet_std', [cell('носитель'), cell('размещение')]);
        const [carrier, placement] = mappingColumns('supply');
        expect(carrier && cellOf(supply, carrier)?.catalog).toBe('носитель');
        expect(placement && cellOf(supply, placement)?.catalog).toBe('размещение');

        const block = row('lt', [cell('Блоки_проф')], { entityType: 'infoblock' });
        const [single] = mappingColumns('infoblock');
        expect(single && cellOf(block, single)?.catalog).toBe('Блоки_проф');
    });
});
