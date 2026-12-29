import { describe, expect, it } from 'vitest';
import type { EV_SS_BXCHECKBOX } from '../../type/event-ss-type';
import {
    getCheckListTitle,
    getCompletedCount,
    getProgress,
    toCheckLists,
} from '../check-list';

const item = (
    ID: string,
    PARENT_ID: string | number | undefined,
    IS_COMPLETE: 'Y' | 'N' = 'N',
) =>
    ({
        ID,
        PARENT_ID,
        IS_COMPLETE,
        TITLE: `Пункт ${ID}`,
        SORT_INDEX: '0',
    }) as EV_SS_BXCHECKBOX;

describe('toCheckLists', () => {
    it('раскладывает пункты по чек-листам, номера бывают строкой и числом', () => {
        const lists = toCheckLists([
            item('1', 0),
            item('2', '0'),
            item('3', undefined),
            item('11', '1', 'Y'),
            item('12', 1),
            item('21', '2'),
        ]);

        expect(
            lists.map(list => [list.ID, list.checkboxes.map(box => box.ID)]),
        ).toEqual([
            ['1', ['11', '12']],
            ['2', ['21']],
            ['3', []],
        ]);
        expect(lists.map(getCompletedCount)).toEqual([1, 0, 0]);
    });

    it('чек-листов нет', () => {
        expect(toCheckLists([])).toEqual([]);
    });
});

describe('getProgress', () => {
    it('сколько выполнено и сколько осталось', () => {
        const [half, done, empty] = toCheckLists([
            item('1', 0),
            item('2', 0),
            item('3', 0),
            item('11', '1', 'Y'),
            item('12', '1'),
            item('21', '2', 'Y'),
        ]).map(getProgress);

        expect(half).toEqual({
            total: 2,
            completed: 1,
            percent: 50,
            isAllDone: false,
        });
        expect(done).toMatchObject({ percent: 100, isAllDone: true });
        expect(empty).toMatchObject({ percent: 0, isAllDone: true });
    });
});

describe('getCheckListTitle', () => {
    it.each([
        ['BX_CHECKLIST_2', 'Чек-лист 2'],
        ['Чек-лист 1', 'Чек-лист 1'],
        ['Проверить клиента', 'Чек-лист: Проверить клиента'],
        ['', 'Чек-лист'],
        [undefined, 'Чек-лист'],
    ])('%s → %s', (TITLE, title) => {
        expect(getCheckListTitle({ TITLE })).toBe(title);
    });
});
