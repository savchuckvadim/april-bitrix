import { describe, expect, it } from 'vitest';
import type { OnecMappingCellContext, OnecMappingDraft } from '../../model';
import { SINGLE_SLOT } from '../onec-mapping.consts';
import { mappingColumns } from '../onec-mapping-columns.util';
import { cellKey, draftChanges, pruneDraft, putDraftCell } from '../onec-mapping-draft.util';
import { cell, ref, row } from './onec-mapping.fixture';

const placementKey = cellKey('internet_std', 'размещение');
const placementContext = (current = ref('размещение', 'old')): OnecMappingCellContext => ({
    entityCode: 'internet_std',
    slot: 'размещение',
    cell: cell('размещение', { current, source: 'manual' }),
});

describe('соответствия 1С: черновик', () => {
    it('выбор другого элемента попадает в черновик', () => {
        const draft = putDraftCell({}, placementKey, placementContext(), ref('размещение', 'new'));
        expect(draft[placementKey]).toMatchObject({
            entityCode: 'internet_std',
            catalog: 'размещение',
            item: { itemKey: 'new' },
        });
    });

    it('возврат к сохранённому убирает правку', () => {
        const context = placementContext();
        const changed = putDraftCell({}, placementKey, context, ref('размещение', 'new'));
        expect(putDraftCell(changed, placementKey, context, ref('размещение', 'old'))).toEqual({});
    });

    it('снятие пишется в справочник текущего элемента', () => {
        const key = cellKey('lt', SINGLE_SLOT);
        const context: OnecMappingCellContext = {
            entityCode: 'lt',
            slot: SINGLE_SLOT,
            cell: cell('Блоки_проф', { current: ref('Блоки_проф', 'p1') }),
        };
        expect(putDraftCell({}, key, context, null)[key]).toEqual({
            entityCode: 'lt',
            catalog: 'Блоки_проф',
            item: null,
        });
    });

    it('блок можно перенести в другой справочник блоков', () => {
        const key = cellKey('lt', SINGLE_SLOT);
        const context: OnecMappingCellContext = {
            entityCode: 'lt',
            slot: SINGLE_SLOT,
            cell: cell('Блоки_проф', { current: ref('Блоки_проф', 'p1') }),
        };
        expect(putDraftCell({}, key, context, ref('БлокиБол', 'b1'))[key]?.catalog).toBe('БлокиБол');
    });

    it('снять пустую ячейку — нечего менять', () => {
        const context: OnecMappingCellContext = {
            entityCode: 'internet_std',
            slot: 'размещение',
            cell: cell('размещение'),
        };
        expect(putDraftCell({}, placementKey, context, null)).toEqual({});
    });
});

describe('соответствия 1С: что уходит на бэк', () => {
    const columns = mappingColumns('supply');

    it('правки превращаются в изменения; снятие — itemKey null', () => {
        const rows = [
            row('internet_std', [
                cell('носитель', { current: ref('носитель', 'c1') }),
                cell('размещение', { current: ref('размещение', 'old') }),
                cell('доставка'),
                cell('периодичность'),
            ]),
        ];
        const draft: OnecMappingDraft = {
            [cellKey('internet_std', 'носитель')]: {
                entityCode: 'internet_std',
                catalog: 'носитель',
                item: null,
            },
            [placementKey]: {
                entityCode: 'internet_std',
                catalog: 'размещение',
                item: ref('размещение', 'new'),
            },
        };
        expect(draftChanges(draft, rows, columns)).toEqual([
            { entityCode: 'internet_std', catalog: 'носитель', itemKey: null },
            { entityCode: 'internet_std', catalog: 'размещение', itemKey: 'new' },
        ]);
    });

    it('после сохранения совпавшие правки вычищаются, остальные остаются', () => {
        const draft: OnecMappingDraft = {
            [placementKey]: {
                entityCode: 'internet_std',
                catalog: 'размещение',
                item: ref('размещение', 'new'),
            },
            [cellKey('internet_std', 'доставка')]: {
                entityCode: 'internet_std',
                catalog: 'доставка',
                item: ref('доставка', 'd1'),
            },
            [cellKey('gone', 'доставка')]: {
                entityCode: 'gone',
                catalog: 'доставка',
                item: ref('доставка', 'd1'),
            },
        };
        const rows = [
            row('internet_std', [
                cell('носитель'),
                cell('размещение', { current: ref('размещение', 'new') }),
                cell('доставка'),
                cell('периодичность'),
            ]),
        ];
        expect(Object.keys(pruneDraft(draft, rows, columns))).toEqual([
            cellKey('internet_std', 'доставка'),
        ]);
    });

    it('если вычищать нечего — тот же объект', () => {
        const draft: OnecMappingDraft = {};
        expect(pruneDraft(draft, [], columns)).toBe(draft);
    });
});
