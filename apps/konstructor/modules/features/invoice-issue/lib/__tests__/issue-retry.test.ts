import { describe, expect, it } from 'vitest';
import { keepRetry, retryStillApplies, type IssueRetry } from '../issue-retry.util';

const retry = (patch: Partial<IssueRetry> = {}): IssueRetry => ({
    plan: 'new-variant',
    variantCreated: false,
    variantSmartId: null,
    invoiceDate: '2026-12-21',
    invoiceNumber: '120',
    fingerprint: 'fp',
    slot: null,
    manager: { name: 'Анна Смирнова', email: '', phone: '', position: '' },
    ...patch,
});

describe('keepRetry', () => {
    it('есть ключ: повтор той же отправкой, план и дата прежние', () => {
        const kept = retry({ slot: { id: 'op', fingerprint: 'f' } });
        expect(keepRetry(kept)).toBe(kept);
    });

    it('вариант уже создан, ключа нет (отказ 4xx): повтор не заводит второй вариант', () => {
        const kept = retry({ variantCreated: true, variantSmartId: 12 });
        expect(keepRetry(kept)).toBe(kept);
    });

    it('ни ключа, ни созданного варианта: следующее нажатие начинается с нуля', () => {
        expect(keepRetry(retry())).toBeNull();
    });
});

describe('retryStillApplies', () => {
    it('тело то же: повтор живёт и несёт прежний номер, дату и вариант', () => {
        const kept = retry({ variantSmartId: 12, invoiceNumber: '120' });
        expect(retryStillApplies(kept, 'fp')).toBe(true);
        expect(kept).toMatchObject({ invoiceNumber: '120', invoiceDate: '2026-12-21', variantSmartId: 12 });
    });

    it('сборка, наборы или параметры изменились: отпечаток другой, повтор отбрасывается', () => {
        expect(retryStillApplies(retry(), 'другой')).toBe(false);
    });

    it('повтора нет', () => {
        expect(retryStillApplies(null, 'fp')).toBe(false);
    });
});
