import { describe, expect, it } from 'vitest';
import {
    canRevertChanges,
    currentTargetVariant,
    decideIssuePlan,
    issueSubmitLabel,
    issueSubmittingLabel,
    type InvoiceIssuePlanInput,
} from '../invoice-issue-plan.util';

const input = (patch: Partial<InvoiceIssuePlanInput> = {}): InvoiceIssuePlanInput => ({
    hadBuild: true,
    hasVariantSmart: true,
    openVariantSmartId: 7,
    matchedVariantSmartId: null,
    variantRecordsCount: 1,
    isNewVariantPending: false,
    isDirty: false,
    ...patch,
});

describe('decideIssuePlan', () => {
    it('пустая сделка: быстрый счёт со слепком и первым вариантом', () => {
        expect(decideIssuePlan(input({ hadBuild: false, openVariantSmartId: null, variantRecordsCount: 0 }))).toBe(
            'first',
        );
        expect(decideIssuePlan(input({ hadBuild: false, hasVariantSmart: false, openVariantSmartId: null }))).toBe(
            'first',
        );
    });

    it('сборка есть, вариант открыт, строки не менялись: счёт как есть', () => {
        expect(decideIssuePlan(input())).toBe('current');
    });

    it('строки изменены при открытом варианте: новый вариант', () => {
        expect(decideIssuePlan(input({ isDirty: true }))).toBe('new-variant');
    });

    it('без смарта вариантов правки счёту не мешают: выставляется как есть', () => {
        expect(decideIssuePlan(input({ hasVariantSmart: false, openVariantSmartId: null, isDirty: true }))).toBe(
            'current',
        );
    });

    it('старая сделка без вариантов или после «Нового варианта»: первый вариант', () => {
        expect(decideIssuePlan(input({ openVariantSmartId: null, variantRecordsCount: 0 }))).toBe('first');
        expect(decideIssuePlan(input({ openVariantSmartId: null, isNewVariantPending: true }))).toBe('first');
    });

    it('варианты есть, ни один не открыт, живая сборка равна незавершённому варианту: счёт к нему', () => {
        const matched = input({ openVariantSmartId: null, variantRecordsCount: 2, matchedVariantSmartId: 9 });
        expect(decideIssuePlan(matched)).toBe('current');
        expect(currentTargetVariant(matched)).toBe(9);
    });

    it('варианты есть, ни один не открыт и совпадения нет: сохранить как новый вариант', () => {
        expect(decideIssuePlan(input({ openVariantSmartId: null, variantRecordsCount: 2 }))).toBe('new-variant');
    });

    it('счёт без варианта бывает только на портале без смарта', () => {
        const noSmart = input({ hasVariantSmart: false, openVariantSmartId: null });
        expect(decideIssuePlan(noSmart)).toBe('current');
        expect(currentTargetVariant(noSmart)).toBeNull();
    });
});

describe('подписи и отмена', () => {
    it('кнопка нового варианта называется целиком', () => {
        expect(issueSubmitLabel('new-variant')).toBe('Сохранить как новый вариант и выставить');
        expect(issueSubmitLabel('current')).toBe('Выставить счёт');
        expect(issueSubmitLabel('first')).toBe('Выставить счёт');
        // экспресс-счёт из компании без сделки: кнопка называет, что создаст сделку
        expect(issueSubmitLabel('first', true)).toBe('Создать сделку и выставить счёт');
        // сделка создана, счёт отказал: повтор идёт в неё, кнопка обычная
        expect(issueSubmitLabel('first', false)).toBe('Выставить счёт');
        expect(issueSubmittingLabel(true)).toBe('Создаю сделку и счёт…');
        expect(issueSubmittingLabel(false)).toBe('Выставляю счёт…');
    });

    it('«Отменить изменения» есть, пока есть сборка и правки; у быстрого счёта её нет', () => {
        expect(canRevertChanges('new-variant', true, true)).toBe(true);
        expect(canRevertChanges('current', true, true)).toBe(true);
        expect(canRevertChanges('current', true, false)).toBe(false);
        expect(canRevertChanges('first', false, true)).toBe(false);
    });
});
