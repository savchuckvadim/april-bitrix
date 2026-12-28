import { describe, expect, it } from 'vitest';
import {
    missingPicks,
    orderPickItems,
    pickListStatusOf,
    togglePick,
} from './setting-pick-list';

/** Живые стадии «ОП Основной» gsr: коды сгенерировал Битрикс. */
const stages = [
    { id: 'C97:NEW', name: 'Холодные' },
    { id: 'C97:UC_YJOC8K', name: 'Прозвон' },
    { id: 'C97:UC_8144OL', name: 'Дозвон' },
    { id: 'C97:UC_EEKDAI', name: 'Не трогать' },
    { id: 'C97:PREPARATION', name: 'Переговоры' },
];

describe('setting-pick-list: выбор из живого списка портала', () => {
    it('выбранные строки идут первыми и видны вопреки поиску', () => {
        const ordered = orderPickItems(
            stages,
            new Set(['C97:UC_EEKDAI']),
            'прозвон',
        );
        expect(ordered.map(stage => stage.id)).toEqual([
            'C97:UC_EEKDAI',
            'C97:UC_YJOC8K',
        ]);
    });

    it('поиск идёт и по названию, и по коду', () => {
        const found = (query: string) =>
            orderPickItems(stages, new Set(), query).map(stage => stage.id);
        expect(found('uc_8144')).toEqual(['C97:UC_8144OL']);
        expect(found('Дозвон')).toEqual(['C97:UC_8144OL']);
        expect(found('  ')).toHaveLength(5);
    });

    it('выбранные значения, которых на портале нет, — отдельно', () => {
        expect(missingPicks(['C97:UC_YJOC8K', 'C97:UC_GONE'], stages)).toEqual([
            'C97:UC_GONE',
        ]);
        expect(missingPicks([], stages)).toEqual([]);
    });

    it('отметка добавляет значение, а в одиночной настройке заменяет', () => {
        expect(togglePick(['34'], '66', true, false)).toEqual(['34', '66']);
        expect(togglePick(['34'], '34', true, false)).toEqual(['34']);
        expect(togglePick(['C97:A'], 'C97:B', true, true)).toEqual(['C97:B']);
        expect(togglePick(['34', '66'], '34', false, false)).toEqual(['66']);
    });

    it('состояние списка: до поиска не просим, «готово» — только после ответа', () => {
        expect(pickListStatusOf(false, true, false)).toBe('idle');
        expect(pickListStatusOf(true, true, false)).toBe('loading');
        expect(pickListStatusOf(true, false, true)).toBe('ready');
        // Запрос упал или не ушёл: пустой список — не «группы удалены».
        expect(pickListStatusOf(true, false, false)).toBe('failed');
    });
});
