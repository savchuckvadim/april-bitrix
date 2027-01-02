import { describe, expect, it } from 'vitest';
import type { ExistingServiceDeal } from '@/modules/entities/service-handover';
import {
    existingDealNote,
    handoverBlocker,
    handoverResultTitle,
    handoverTargetOptions,
    openRpaWarning,
    serviceDealCheckNote,
} from '../handover-view.util';

const deal = (over: Partial<ExistingServiceDeal> = {}): ExistingServiceDeal => ({
    id: 300,
    title: 'ООО Ромашка',
    stageId: null,
    createdAt: null,
    matchedBy: 'link',
    ...over,
});

const MANAGER = { id: 77, name: 'Пётр Петров', position: '' };

describe('тексты окна передачи', () => {
    it('варианты: обновить найденную или создать новую', () => {
        expect(handoverTargetOptions(deal()).map(option => [option.mode, option.label])).toEqual([
            ['update', 'Обновить сделку № 300 «ООО Ромашка»'],
            ['create', 'Создать новую сделку'],
        ]);
        expect(handoverTargetOptions(deal({ title: null }))[0]?.label).toBe('Обновить сделку № 300');
    });

    it('сделка найдена по компании: просим проверить', () => {
        expect(existingDealNote(deal())).toContain('уже передан');
        expect(existingDealNote(deal({ matchedBy: 'company' }))).toContain('проверьте');
    });

    it('поиск сервисной сделки не удался: окно говорит об этом', () => {
        expect(serviceDealCheckNote({ isServiceDealCheckFailed: true })).toContain('проверим ещё раз');
        expect(serviceDealCheckNote({ isServiceDealCheckFailed: false })).toBeNull();
    });

    it('передать нельзя без менеджера ОС и пока сделка сохраняется', () => {
        expect(handoverBlocker({ manager: null }, false)).toBe('Выберите менеджера ОС');
        expect(handoverBlocker({ manager: MANAGER }, true)).toContain('сохраняется');
        expect(handoverBlocker({ manager: MANAGER }, false)).toBeNull();
    });

    it('открытая заявка RPA: предупреждение с номером', () => {
        expect(openRpaWarning(88, 'done')).toContain('№ 88');
        expect(openRpaWarning(null, 'done')).toBeNull();
        expect(openRpaWarning(null, 'pending')).toBeNull();
    });

    it('открытую заявку проверить не удалось: окно просит посмотреть самому', () => {
        expect(openRpaWarning(null, 'failed')).toContain('Проверьте это в сделке');
    });

    it('итог по действию', () => {
        expect(handoverResultTitle({ dealId: 321, action: 'created' })).toBe('Сервисная сделка № 321 создана');
        expect(handoverResultTitle({ dealId: 300, action: 'updated' })).toBe('Сервисная сделка № 300 обновлена');
    });
});
