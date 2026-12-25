import { describe, expect, it } from 'vitest';
import { groupSidebarItems } from './sidebar-groups.util';

interface Item {
    id: number;
    group?: string;
}

const item = (id: number, group?: string): Item => ({ id, group });

describe('groupSidebarItems', () => {
    it('пункты без group — одна группа без заголовка', () => {
        const items = [item(1), item(2)];

        expect(groupSidebarItems(items)).toEqual([{ title: null, items }]);
    });

    it('заголовок — у каждой новой группы, порядок пунктов сохраняется', () => {
        const items = [item(3, 'А'), item(1, 'А'), item(2, 'Б')];

        const groups = groupSidebarItems(items);

        expect(groups).toEqual([
            { title: 'А', items: [items[0], items[1]] },
            { title: 'Б', items: [items[2]] },
        ]);
        expect(groups.flatMap(group => group.items)).toEqual(items);
    });

    it('пункты без group рядом с группами идут без заголовка', () => {
        expect(
            groupSidebarItems([item(1), item(2, 'А'), item(3)]).map(
                group => group.title,
            ),
        ).toEqual([null, 'А', null]);
    });

    it('пустая строка — как без группы, пустой список — нет групп', () => {
        expect(groupSidebarItems([item(1, '')])[0]?.title).toBeNull();
        expect(groupSidebarItems([])).toEqual([]);
    });
});
