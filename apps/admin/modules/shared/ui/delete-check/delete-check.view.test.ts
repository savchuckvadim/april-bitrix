import { describe, expect, it } from 'vitest';
import type { DeletionCheck } from './delete-check.types';
import { canConfirmDeletion, deletionItemLine, isDeletionBlocked } from './delete-check.view';

const check = (patch: Partial<DeletionCheck> = {}): DeletionCheck => ({
    id: 7,
    title: 'garant.bitrix24.ru',
    canDelete: true,
    blockers: [],
    removable: [],
    ...patch,
});
const item = { title: 'Сделки', count: 100, more: false, hint: null };

describe('deletionItemLine', () => {
    it('пишет число и «больше N»', () => {
        expect(deletionItemLine(item)).toBe('Сделки — 100');
        expect(deletionItemLine({ ...item, more: true })).toBe('Сделки — больше 100');
    });
});

describe('canConfirmDeletion', () => {
    it('только при полном совпадении', () => {
        expect(canConfirmDeletion(check(), 'garant.bitrix24.ru')).toBe(true);
        expect(canConfirmDeletion(check(), 'april-garant.bitrix24.ru')).toBe(false);
        expect(canConfirmDeletion(check(), 'garant.bitrix24')).toBe(false);
        expect(canConfirmDeletion(check(), '')).toBe(false);
    });

    it('не даёт удалить, когда что-то мешает', () => {
        for (const blocked of [check({ blockers: [item] }), check({ canDelete: false })]) {
            expect(isDeletionBlocked(blocked)).toBe(true);
            expect(canConfirmDeletion(blocked, blocked.title)).toBe(false);
        }
    });
});
