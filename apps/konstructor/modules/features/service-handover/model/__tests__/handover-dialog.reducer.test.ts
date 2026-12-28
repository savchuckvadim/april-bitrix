import { describe, expect, it } from 'vitest';
import type { ExistingServiceDeal, HandoverPrepared, HandoverResult } from '@/modules/entities/service-handover';
import { handoverDialogReducer, INITIAL_HANDOVER_STATE, initialHandoverForm } from '../handover-dialog.reducer';
import type { HandoverDialogAction, HandoverDialogState } from '../types';

const existing = (matchedBy: ExistingServiceDeal['matchedBy']): ExistingServiceDeal => ({
    id: 300,
    title: 'ООО Ромашка',
    stageId: 'C5:REG_ONE',
    createdAt: null,
    matchedBy,
});

const prepared = (over: Partial<HandoverPrepared> = {}): HandoverPrepared => ({
    companyId: 1,
    companyTitle: 'ООО Ромашка',
    currentRegistrationList: '61-000-001',
    complectArmIds: ['7001'],
    existingServiceDeal: null,
    isServiceDealCheckFailed: false,
    ...over,
});

const MANAGER = { id: 77, name: 'Пётр Петров', position: 'Менеджер ОС' };
const RESULT: HandoverResult = { dealId: 321, action: 'created', variantsCopied: 1, warnings: [] };

const run = (...actions: HandoverDialogAction[]): HandoverDialogState =>
    actions.reduce(handoverDialogReducer, INITIAL_HANDOVER_STATE);

describe('начальные ответы окна передачи', () => {
    it('рег. лист и id уже записаны: подставлены, менеджера ОС выбирает человек', () => {
        expect(initialHandoverForm(prepared())).toEqual({
            registrationList: '61-000-001',
            armIds: ['7001'],
            manager: null,
            mode: 'create',
        });
    });

    it.each([
        ['со ссылкой на эту продажу: обновить', 'link', 'update'],
        ['найдена по компании, может быть другой поставкой: новая', 'company', 'create'],
    ] as const)('сервисная сделка %s', (_label, matchedBy, mode) => {
        expect(initialHandoverForm(prepared({ existingServiceDeal: existing(matchedBy) })).mode).toBe(mode);
    });
});

describe('фазы окна передачи', () => {
    const opened: HandoverDialogAction = { type: 'loaded', prepared: prepared() };
    const filled: HandoverDialogAction = { type: 'change', patch: { manager: MANAGER } };

    it('загрузка → форма → отправка → итог с именем менеджера', () => {
        expect(run().phase).toBe('loading');
        expect(run(opened).phase).toBe('form');
        expect(run(opened, filled, { type: 'send' }).phase).toBe('sending');
        expect(run(opened, filled, { type: 'send' }, { type: 'sent', result: RESULT })).toEqual({
            phase: 'done',
            result: RESULT,
            managerName: 'Пётр Петров',
        });
    });

    it('данные не загрузились: ошибка, повтор возвращает загрузку', () => {
        const failed: HandoverDialogAction = { type: 'loadFailed', error: 'нет связи' };
        expect(run(failed)).toEqual({ phase: 'failed', error: 'нет связи' });
        expect(run(failed, { type: 'load' }).phase).toBe('loading');
    });

    it('отправка не удалась: введённое остаётся, причина видна до первой правки', () => {
        const failed = run(opened, filled, { type: 'send' }, { type: 'sendFailed', error: 'Битрикс не ответил' });
        expect(failed).toMatchObject({ phase: 'form', error: 'Битрикс не ответил', form: { manager: MANAGER } });
        expect(handoverDialogReducer(failed, { type: 'change', patch: { armIds: [] } })).toMatchObject({ error: null });
    });

    it('во время отправки поля не меняются', () => {
        const sending = run(opened, filled, { type: 'send' });
        expect(handoverDialogReducer(sending, { type: 'change', patch: { manager: null } })).toBe(sending);
    });
});
