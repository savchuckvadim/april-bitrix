import { describe, expect, it } from 'vitest';
import {
    CARD_VIEW_TASKS_THRESHOLD,
    getEventListView,
    TABLE_MIN_WIDTH,
} from '../list-view';

const WIDE = 1900;

describe('getEventListView', () => {
    it('задач мало — карточки и в широком окне', () => {
        expect(getEventListView(1, WIDE)).toBe('cards');
        expect(getEventListView(CARD_VIEW_TASKS_THRESHOLD - 1, WIDE)).toBe(
            'cards',
        );
    });

    it('задач много, окно широкое — таблица', () => {
        expect(getEventListView(CARD_VIEW_TASKS_THRESHOLD, WIDE)).toBe('table');
        expect(getEventListView(50, TABLE_MIN_WIDTH)).toBe('table');
    });

    it.each([400, 560, 630, TABLE_MIN_WIDTH - 1])(
        'окно %i px — карточки при любом числе задач',
        width => {
            expect(getEventListView(50, width)).toBe('cards');
        },
    );
});
