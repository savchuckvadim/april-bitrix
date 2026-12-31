import { describe, expect, it } from 'vitest';
import { shouldCreateVariantOnSave, type AutoVariantInput } from './auto-variant.util';

const ready: AutoVariantInput = {
    hasSmart: true,
    dealId: 7,
    isListReady: true,
    recordsCount: 0,
    openVariantSmartId: null,
    isBusy: false,
    isNewVariantPending: false,
    hasMainRow: true,
    isServiceSmartMode: false,
};

describe('shouldCreateVariantOnSave', () => {
    it('сделка без вариантов с главной строкой — создаёт первый', () => {
        expect(shouldCreateVariantOnSave(ready)).toBe(true);
    });

    it('без смарта, сделки, списка, главной строки или при занятости — нет', () => {
        expect(shouldCreateVariantOnSave({ ...ready, hasSmart: false })).toBe(false);
        expect(shouldCreateVariantOnSave({ ...ready, dealId: null })).toBe(false);
        expect(shouldCreateVariantOnSave({ ...ready, isListReady: false })).toBe(false);
        expect(shouldCreateVariantOnSave({ ...ready, hasMainRow: false })).toBe(false);
        expect(shouldCreateVariantOnSave({ ...ready, isBusy: true })).toBe(false);
    });

    it('«следующий период» сервиса: сам вариант не заводится, «Новый вариант» создаёт', () => {
        const nextPeriod: AutoVariantInput = { ...ready, isServiceSmartMode: true };

        expect(shouldCreateVariantOnSave(nextPeriod)).toBe(false);
        expect(shouldCreateVariantOnSave({ ...nextPeriod, isNewVariantPending: true })).toBe(true);
        expect(shouldCreateVariantOnSave({ ...nextPeriod, recordsCount: 2, isNewVariantPending: true })).toBe(true);
    });

    it('варианты есть — не создаёт', () => {
        expect(shouldCreateVariantOnSave({ ...ready, recordsCount: 2 })).toBe(false);
    });

    it('вариант открыт — не создаёт, даже при признаке нового', () => {
        expect(
            shouldCreateVariantOnSave({
                ...ready,
                openVariantSmartId: 11,
                isNewVariantPending: true,
            }),
        ).toBe(false);
    });

    it('признак «новый вариант» создаёт при любом числе вариантов', () => {
        expect(
            shouldCreateVariantOnSave({
                ...ready,
                recordsCount: 3,
                isNewVariantPending: true,
            }),
        ).toBe(true);
    });
});
