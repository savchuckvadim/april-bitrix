import { describe, expect, it } from 'vitest';
import { mappingColumns } from '../onec-mapping-columns.util';
import {
    buildColumnOptions,
    emptyCatalogs,
    refLabel,
    refValue,
    sameRef,
} from '../onec-mapping-options.util';
import { pickItem, ref } from './onec-mapping.fixture';

describe('соответствия 1С: варианты выбора', () => {
    it('папки и удалённые элементы не предлагаются', () => {
        const [column] = mappingColumns('complect');
        if (!column) throw new Error('нет колонки');
        const options = buildColumnOptions(column, {
            Комплекты: [
                pickItem('Комплекты', 'a', { name: '\tГАРАНТ-Бухгалтер', code: '1' }),
                pickItem('Комплекты', 'folder', { isFolder: true }),
                pickItem('Комплекты', 'gone', { removed: true }),
            ],
        });
        expect(options.options).toEqual([
            {
                value: refValue({ catalog: 'Комплекты', itemKey: 'a' }),
                label: 'ГАРАНТ-Бухгалтер',
                hint: 'код 1',
                keywords: ['1', 'a'],
            },
        ]);
        expect(options.refs.get(refValue({ catalog: 'Комплекты', itemKey: 'a' }))).not.toHaveProperty(
            'isFolder',
        );
    });

    it('у блока варианты из всех справочников блоков с подписью справочника', () => {
        const [column] = mappingColumns('infoblock');
        if (!column) throw new Error('нет колонки');
        const options = buildColumnOptions(column, {
            БлокиБол: [pickItem('БлокиБол', 'b1', { code: '3' })],
            Блоки_проф: [pickItem('Блоки_проф', 'p1')],
        });
        expect(options.options.map(option => option.hint)).toEqual(['БлокиБол · код 3', 'Блоки_проф']);
    });

    it('одинаковые ключи в разных справочниках — разные варианты', () => {
        expect(refValue(ref('БлокиБол', '1'))).not.toBe(refValue(ref('Блоки_мал', '1')));
    });

    it('сравнение элементов учитывает справочник и пустоту', () => {
        expect(sameRef(null, null)).toBe(true);
        expect(sameRef(null, undefined)).toBe(true);
        expect(sameRef(ref('A', '1'), null)).toBe(false);
        expect(sameRef(ref('A', '1'), undefined)).toBe(false);
        expect(sameRef(ref('A', '1'), ref('A', '1', { name: 'другое имя' }))).toBe(true);
        expect(sameRef(ref('A', '1'), ref('B', '1'))).toBe(false);
    });

    it('пустые справочники вкладки — те, где нет ни одного элемента', () => {
        expect(emptyCatalogs(['A', 'B', 'C'], { A: [pickItem('A', '1')], B: [] })).toEqual(['B', 'C']);
    });

    it('пустое имя подписывается', () => {
        expect(refLabel({ name: ' \t' })).toBe('(без имени)');
    });
});
