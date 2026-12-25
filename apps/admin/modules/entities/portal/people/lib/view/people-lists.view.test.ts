import { describe, expect, it } from 'vitest';
import {
    enrolled,
    newcomer,
    PEOPLE_LISTS,
    peopleResponse,
} from './person.fixture';
import {
    hasSubscriptions,
    listsOfKind,
    listsPatch,
    listTitles,
    patchedLists,
    patchFrom,
    personLists,
    togglePatch,
    withPersonLists,
} from './people-lists.view';

describe('списки ответа', () => {
    it('делятся на принадлежность и рассылки', () => {
        expect(listsOfKind(PEOPLE_LISTS, 'part').map(l => l.title)).toEqual([
            'ОП',
            'ОС',
        ]);
        expect(
            listsOfKind(PEOPLE_LISTS, 'subscription').map(l => l.title),
        ).toEqual(['Отчёт владельцу', 'Аудит сделок']);
    });

    it('названия списков человека', () => {
        expect(listTitles(['deal_audit', 'part_op'], PEOPLE_LISTS)).toEqual([
            'Аудит сделок',
            'ОП',
        ]);
        expect(listTitles(['calls_rop'], PEOPLE_LISTS)).toEqual([
            'список без названия',
        ]);
    });

    it('рассылки есть, только если человек хотя бы в одной', () => {
        expect(
            hasSubscriptions(enrolled({ lists: ['part_op'] }), PEOPLE_LISTS),
        ).toBe(false);
        expect(
            hasSubscriptions(
                enrolled({ lists: ['part_op', 'deal_audit'] }),
                PEOPLE_LISTS,
            ),
        ).toBe(true);
    });
});

describe('переключение списка', () => {
    it('не был — добавить, был — убрать', () => {
        expect(togglePatch(newcomer(), 'part_op')).toEqual({ part_op: true });
        expect(
            togglePatch(newcomer({ lists: ['part_op'] }), 'part_op'),
        ).toEqual({ part_op: false });
    });

    it('правка меняет только свои списки', () => {
        expect(
            patchedLists(['part_op', 'deal_audit'], {
                part_op: false,
                owner_report: true,
                deal_audit: true,
            }),
        ).toEqual(['deal_audit', 'owner_report']);
    });

    it('очистка — все списки человека сразу', () => {
        expect(listsPatch(['part_op', 'deal_audit'], false)).toEqual({
            part_op: false,
            deal_audit: false,
        });
    });
});

describe('правка на экране', () => {
    const ivan = newcomer({ lists: ['part_op'] });
    const data = peopleResponse([
        ivan,
        newcomer({ key: 'bx:8', bitrixUserId: '8', lists: ['part_op'] }),
    ]);

    it('трогает только своего человека', () => {
        const next = withPersonLists(data, '7', { owner_report: true });
        expect(personLists(next, '7')).toEqual(['part_op', 'owner_report']);
        expect(personLists(next, '8')).toEqual(['part_op']);
    });

    it('откат возвращает прежнее, соседнюю правку не теряет', () => {
        const patch = togglePatch(ivan, 'part_op');
        const before = patchFrom(patch, personLists(data, '7'));
        const changed = withPersonLists(
            withPersonLists(data, '7', patch),
            '7',
            { deal_audit: true },
        );
        expect(personLists(changed, '7')).toEqual(['deal_audit']);
        expect(
            personLists(withPersonLists(changed, '7', before), '7'),
        ).toEqual(['deal_audit', 'part_op']);
    });

    it('человека на экране нет — пусто', () => {
        expect(personLists(data, '99')).toEqual([]);
        expect(personLists(undefined, '7')).toEqual([]);
    });
});
