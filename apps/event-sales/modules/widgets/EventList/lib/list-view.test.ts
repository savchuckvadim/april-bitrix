import { describe, expect, it } from 'vitest';
import { CARD_VIEW_TASKS_THRESHOLD, getEventListView } from './list-view';

describe('представление списка дел', () => {
    it('по умолчанию — карточки, пока дел меньше порога', () => {
        expect(getEventListView(0)).toBe('cards');
        expect(getEventListView(CARD_VIEW_TASKS_THRESHOLD - 1)).toBe('cards');
        expect(getEventListView(CARD_VIEW_TASKS_THRESHOLD)).toBe('table');
    });

    it('черта listAlwaysTable в small display — таблица даже для одного дела', () => {
        expect(getEventListView(1, true)).toBe('table');
        expect(getEventListView(0, true)).toBe('table');
    });

    it('без черты поведение прежнее', () => {
        expect(getEventListView(1, false)).toBe('cards');
    });
});
