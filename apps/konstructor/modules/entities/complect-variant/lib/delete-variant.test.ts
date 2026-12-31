import { describe, expect, it } from 'vitest';
import {
    describeVariantDeleteResult,
    isBitrixDeleteConfirmed,
    isVariantDeletable,
    VARIANT_DELETE_BLOCKED_HINT,
    VARIANT_DELETE_MANUAL_TOAST_MS,
    VARIANT_DELETE_RUNNING_HINT,
    variantDeleteBlocker,
} from './delete-variant';

describe('удаление варианта: можно ли', () => {
    it('закрытый вариант удалять можно', () => {
        expect(isVariantDeletable(5001, null)).toBe(true);
        expect(isVariantDeletable(5001, 5002)).toBe(true);
    });

    it('вариант, открытый в редакторе, удалять нельзя', () => {
        expect(isVariantDeletable(5001, 5001)).toBe(false);
    });

    it('без идентификатора смарта удалять нечего', () => {
        expect(isVariantDeletable(null, null)).toBe(false);
        expect(isVariantDeletable(0, null)).toBe(false);
        expect(isVariantDeletable(-3, null)).toBe(false);
        expect(isVariantDeletable(1.5, null)).toBe(false);
    });

    it('почему нельзя: вариант открыт или принадлежит действующему комплекту', () => {
        expect(variantDeleteBlocker(5001, 5002, false)).toBeNull();
        expect(variantDeleteBlocker(5001, 5001, false)).toBe(VARIANT_DELETE_BLOCKED_HINT);
        expect(variantDeleteBlocker(5001, 5002, true)).toBe(VARIANT_DELETE_RUNNING_HINT);
        // сначала то, что можно исправить тут же
        expect(variantDeleteBlocker(5001, 5001, true)).toBe(VARIANT_DELETE_BLOCKED_HINT);
    });
});

describe('удаление варианта: ответ Битрикса', () => {
    it('пустой массив — успех crm.item.delete', () => {
        expect(isBitrixDeleteConfirmed([])).toBe(true);
        expect(isBitrixDeleteConfirmed(true)).toBe(true);
    });

    it('нет результата или false — сбой', () => {
        expect(isBitrixDeleteConfirmed(undefined)).toBe(false);
        expect(isBitrixDeleteConfirmed(null)).toBe(false);
        expect(isBitrixDeleteConfirmed(false)).toBe(false);
    });
});

describe('удаление варианта: уведомление', () => {
    it('успех', () => {
        expect(
            describeVariantDeleteResult({ status: 'deleted' }, 'Вариант 1'),
        ).toEqual({
            kind: 'success',
            text: 'Вариант «Вариант 1» удалён',
        });
    });

    it('сбой Битрикса: запись удалена, элемент остался', () => {
        const toast = describeVariantDeleteResult(
            { status: 'bitrix-failed', message: 'Доступ запрещён' },
            'Вариант 1',
        );
        expect(toast.kind).toBe('error');
        expect(toast.text).toContain('удалён из конструктора');
        expect(toast.text).toContain('элемент в Битриксе остался');
        expect(toast.text).toContain('Доступ запрещён');
        expect(toast.durationMs).toBe(VARIANT_DELETE_MANUAL_TOAST_MS);
    });

    it('отказ сервера', () => {
        const toast = describeVariantDeleteResult(
            { status: 'failed', message: 'нет связи' },
            'Вариант 1',
        );
        expect(toast).toEqual({
            kind: 'error',
            text: 'Вариант «Вариант 1» не удалён: нет связи',
        });
    });

    it('удалять нельзя: тот же текст, что у подсказки кнопки', () => {
        expect(
            describeVariantDeleteResult({ status: 'blocked', message: VARIANT_DELETE_RUNNING_HINT }, 'Вариант 1'),
        ).toEqual({ kind: 'error', text: VARIANT_DELETE_RUNNING_HINT });
    });
});
