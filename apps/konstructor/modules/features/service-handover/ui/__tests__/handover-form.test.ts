import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { HandoverPrepared } from '@/modules/entities/service-handover';
import { initialHandoverForm } from '../../model/handover-dialog.reducer';
import { HandoverForm } from '../HandoverForm';

// окно выбора сотрудника живёт во фрейме Битрикса, разметке формы оно не нужно
vi.mock('../../lib/service-manager', () => ({
    EMPLOYEE_DIALOG_UNAVAILABLE: 'unavailable',
    pickServiceManager: () => Promise.resolve(null),
}));

const PREPARED: HandoverPrepared = {
    companyId: 1,
    companyTitle: 'ООО Ромашка',
    currentRegistrationList: '61-000-001',
    complectArmIds: ['7001', '7002'],
    existingServiceDeal: null,
    isServiceDealCheckFailed: false,
};

const render = (prepared: HandoverPrepared, rpaWarning: string | null = null): string =>
    renderToStaticMarkup(
        createElement(HandoverForm, {
            prepared,
            form: initialHandoverForm(prepared),
            disabled: false,
            rpaWarning,
            onChange: () => undefined,
        }),
    );

describe('форма окна передачи', () => {
    it('три поля, записанное раньше подставлено', () => {
        const html = render(PREPARED);
        expect(html).toContain('Менеджер ОС');
        expect(html).toContain('Рег. лист');
        expect(html).toContain('АРМ id комплекта');
        expect(html).toContain('value="61-000-001"');
        expect(html).toContain('Убрать 7001');
        expect(html).toContain('Убрать 7002');
        expect(html).not.toContain('Обновить сделку');
    });

    it('сервисная сделка уже есть: выбор, обновить её или создать новую', () => {
        const html = render({
            ...PREPARED,
            existingServiceDeal: { id: 300, title: 'ООО Ромашка', stageId: null, createdAt: null, matchedBy: 'link' },
        });
        expect(html).toContain('Обновить сделку № 300');
        expect(html).toContain('Создать новую сделку');
    });

    it('Битрикс не ответил на поиск сделки: предупреждение на виду', () => {
        const note = 'Битрикс не ответил, есть ли уже сервисная сделка';
        expect(render(PREPARED)).not.toContain(note);
        expect(render({ ...PREPARED, isServiceDealCheckFailed: true })).toContain(note);
    });

    it('открытая заявка RPA: предупреждение на виду', () => {
        expect(render(PREPARED, 'У сделки открыта заявка на поставку № 88')).toContain('№ 88');
    });
});
