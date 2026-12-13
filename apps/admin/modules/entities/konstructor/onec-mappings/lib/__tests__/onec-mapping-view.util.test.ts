import { describe, expect, it } from 'vitest';
import { mappingColumns } from '../onec-mapping-columns.util';
import { cellKey } from '../onec-mapping-draft.util';
import { buildColumnOptions, refValue } from '../onec-mapping-options.util';
import {
    buildCellView,
    buildMappingView,
    mappingStats,
    saveButtonLabel,
    statsLine,
} from '../onec-mapping-view.util';
import { cell, pickItem, ref, row } from './onec-mapping.fixture';

const [complectColumn] = mappingColumns('complect');
const [blockColumn] = mappingColumns('infoblock');
if (!complectColumn || !blockColumn) throw new Error('нет колонок');

const complectOptions = buildColumnOptions(complectColumn, {
    Комплекты: [pickItem('Комплекты', 'buh', { name: 'ГАРАНТ-Бухгалтер' }), pickItem('Комплекты', 'ur')],
});

describe('соответствия 1С: ячейка для показа', () => {
    it('пустая ячейка с подсказкой: без бейджей, подсказку можно принять', () => {
        const view = buildCellView(
            'k',
            cell('Комплекты', { suggestion: ref('Комплекты', 'buh', { name: 'ГАРАНТ-Бухгалтер' }) }),
            undefined,
            complectColumn,
            complectOptions,
        );
        expect(view.value).toBeUndefined();
        expect(view.badges).toEqual([]);
        expect(view.suggestionLabel).toBe('ГАРАНТ-Бухгалтер');
    });

    it('подсказка, совпавшая с выбранным, не показывается', () => {
        const buh = ref('Комплекты', 'buh');
        const view = buildCellView(
            'k',
            cell('Комплекты', { current: buh, source: 'auto', suggestion: buh }),
            undefined,
            complectColumn,
            complectOptions,
        );
        expect(view.suggestion).toBeNull();
        expect(view.badges.map(badge => badge.key)).toEqual(['auto']);
    });

    it('правка черновика перекрывает сохранённое и помечается', () => {
        const view = buildCellView(
            'k',
            cell('Комплекты', { current: ref('Комплекты', 'buh'), source: 'manual' }),
            { entityCode: 'buh', catalog: 'Комплекты', item: ref('Комплекты', 'ur') },
            complectColumn,
            complectOptions,
        );
        expect(view.value).toBe(refValue(ref('Комплекты', 'ur')));
        expect(view.badges.map(badge => badge.key)).toEqual(['draft']);
    });

    it('удалённый из выгрузки элемент остаётся видимым вариантом с пометкой', () => {
        const gone = ref('Комплекты', 'gone', { name: 'Старый', removed: true });
        const view = buildCellView(
            'k',
            cell('Комплекты', { current: gone, source: 'manual' }),
            undefined,
            complectColumn,
            complectOptions,
        );
        expect(view.options[0]).toMatchObject({ value: refValue(gone), label: 'Старый (нет в выгрузке)' });
        expect(view.options).toHaveLength(complectOptions.options.length + 1);
        expect(view.badges.map(badge => badge.key)).toEqual(['manual', 'removed']);
    });

    it('у блока подсказка подписана справочником', () => {
        const view = buildCellView(
            'k',
            cell('БлокиБол', { suggestion: ref('Блоки_мал', 'm1', { name: 'Законодательство' }) }),
            undefined,
            blockColumn,
            buildColumnOptions(blockColumn, {}),
        );
        expect(view.suggestionLabel).toBe('Законодательство (Блоки_мал)');
    });
});

describe('соответствия 1С: строки и сводка', () => {
    const columns = mappingColumns('supply');
    const rows = [
        row('internet_std', [
            cell('носитель', { current: ref('носитель', 'c1') }),
            cell('размещение', { suggestion: ref('размещение', 'p1') }),
            cell('доставка', { current: ref('доставка', 'd1', { removed: true }) }),
        ]),
    ];

    it('ячейка без пары у колонки — пустая, контекст по ключу есть у остальных', () => {
        const view = buildMappingView(rows, columns, {}, {});
        expect(view.rows[0]?.cells.map(item => item.view === null)).toEqual([false, false, false, true]);
        expect(view.contexts.get(cellKey('internet_std', 'размещение'))?.cell.catalog).toBe('размещение');
        expect(view.contexts.has(cellKey('internet_std', 'периодичность'))).toBe(false);
    });

    it('сводка считает заполненные, подсказки для пустых и удалённые', () => {
        const stats = mappingStats(rows);
        expect(stats).toEqual({ cells: 3, filled: 2, suggested: 1, removed: 1 });
        expect(statsLine(stats)).toBe(
            'Сопоставлено 2 из 3 · есть подсказка для пустых: 1 · выбранных элементов нет в выгрузке: 1',
        );
        expect(statsLine({ cells: 2, filled: 2, suggested: 0, removed: 0 })).toBe('Сопоставлено 2 из 2');
    });

    it('кнопка сохранения называет число правок', () => {
        expect(saveButtonLabel(0, false)).toBe('Сохранить');
        expect(saveButtonLabel(3, false)).toBe('Сохранить (3)');
        expect(saveButtonLabel(3, true)).toBe('Сохраняем…');
    });
});
