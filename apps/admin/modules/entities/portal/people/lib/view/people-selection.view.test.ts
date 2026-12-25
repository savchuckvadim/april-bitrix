import { describe, expect, it } from 'vitest';
import { ENROLL_BATCH_LIMIT } from '../../consts/enroll.const';
import { enrolled, newcomer } from './person.fixture';
import {
    isAllSelected,
    selectedPeople,
    toggleAll,
    toggleKey,
} from './people-selection.view';

const newcomers = (count: number) =>
    Array.from({ length: count }, (_, index) =>
        newcomer({ key: `bx:${index + 1}`, bitrixUserId: `${index + 1}` }),
    );

describe('отметка одного', () => {
    it('ставится и снимается', () => {
        expect(toggleKey([], 'bx:1')).toEqual(['bx:1']);
        expect(toggleKey(['bx:1', 'bx:2'], 'bx:1')).toEqual(['bx:2']);
    });

    it('сверх предела пачки не ставится', () => {
        const full = newcomers(ENROLL_BATCH_LIMIT).map(person => person.key);
        expect(toggleKey(full, 'bx:999')).toEqual(full);
    });
});

describe('отметка всех показанных', () => {
    it('берёт только тех, кого можно завести', () => {
        const visible = [...newcomers(2), enrolled({ key: 'bx:50' })];
        const selected = toggleAll(visible, []);
        expect(selected).toEqual(['bx:1', 'bx:2']);
        expect(isAllSelected(visible, selected)).toBe(true);
    });

    it('повторное нажатие снимает показанных, скрытых не трогает', () => {
        expect(
            toggleAll(newcomers(2), ['bx:1', 'bx:2', 'bx:9']),
        ).toEqual(['bx:9']);
    });

    it('больше предела — первые из показанных, следующее нажатие снимает', () => {
        const visible = newcomers(ENROLL_BATCH_LIMIT + 5);
        const selected = toggleAll(visible, []);
        expect(selected).toHaveLength(ENROLL_BATCH_LIMIT);
        expect(toggleAll(visible, selected)).toEqual([]);
    });

    it('заводить некого — флажок не стоит', () => {
        expect(isAllSelected([enrolled()], [])).toBe(false);
    });
});

describe('selectedPeople', () => {
    it('заведённый после отметки в пачку не попадает', () => {
        const people = [
            newcomer({ key: 'bx:1' }),
            enrolled({ key: 'bx:2' }),
            newcomer({ key: 'bx:3' }),
        ];
        expect(
            selectedPeople(people, ['bx:1', 'bx:2']).map(person => person.key),
        ).toEqual(['bx:1']);
    });
});
