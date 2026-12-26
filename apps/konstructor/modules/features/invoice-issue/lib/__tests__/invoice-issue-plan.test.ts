import { describe, expect, it } from 'vitest';
import {
    canRevertChanges,
    currentTargetVariant,
    decideIssuePlan,
    hasDirtyVariantChoice,
    isCurrentVariantPlan,
    issueSubmitLabel,
    issueSubmittingLabel,
    NEW_VARIANT_SUBMIT_LABEL,
    revertsOnLeave,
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

    it('строки изменены при открытом варианте: решает выбор менеджера, по умолчанию — изменить текущий', () => {
        expect(decideIssuePlan(input({ isDirty: true }))).toBe('update-current');
        expect(decideIssuePlan(input({ isDirty: true, dirtyChoice: 'update-current' }))).toBe('update-current');
        expect(decideIssuePlan(input({ isDirty: true, dirtyChoice: 'new-variant' }))).toBe('new-variant');
        expect(hasDirtyVariantChoice(input({ isDirty: true }))).toBe(true);
    });

    it('выбор есть только у правленого открытого варианта; в остальных случаях он ничего не меняет', () => {
        const pick = { dirtyChoice: 'new-variant' as const };
        // без правок — как есть
        expect(decideIssuePlan(input(pick))).toBe('current');
        expect(hasDirtyVariantChoice(input())).toBe(false);
        // без смарта — как есть
        expect(decideIssuePlan(input({ ...pick, hasVariantSmart: false, openVariantSmartId: null, isDirty: true }))).toBe(
            'current',
        );
        // вариант не открыт, но совпал — к нему
        expect(
            decideIssuePlan(input({ dirtyChoice: 'update-current', openVariantSmartId: null, variantRecordsCount: 2, matchedVariantSmartId: 9, isDirty: true })),
        ).toBe('current');
        // вариант не открыт и не совпал — новый вариант, одна кнопка
        const unmatched = input({ dirtyChoice: 'update-current', openVariantSmartId: null, variantRecordsCount: 2, isDirty: true });
        expect(decideIssuePlan(unmatched)).toBe('new-variant');
        expect(hasDirtyVariantChoice(unmatched)).toBe(false);
        // пустая сделка и экспресс — first
        expect(decideIssuePlan(input({ ...pick, hadBuild: false, isDirty: true }))).toBe('first');
        expect(hasDirtyVariantChoice(input({ hadBuild: false, isDirty: true }))).toBe(false);
    });

    it('вариант в финальной стадии, открытый вручную: правки уходят только новым вариантом, кнопка одна', () => {
        const final = input({ isDirty: true, isOpenVariantFinal: true });
        expect(hasDirtyVariantChoice(final)).toBe(false);
        expect(decideIssuePlan(final)).toBe('new-variant');
        // выбор менеджера его не меняет, без правок — как есть
        expect(decideIssuePlan({ ...final, dirtyChoice: 'update-current' })).toBe('new-variant');
        expect(decideIssuePlan(input({ isOpenVariantFinal: true }))).toBe('current');
    });

    it('«изменить текущий» — счёт к тому же варианту, откат при уходе до выдачи и «Отменить изменения» остаются', () => {
        expect(isCurrentVariantPlan('update-current')).toBe(true);
        expect(isCurrentVariantPlan('current')).toBe(true);
        expect(isCurrentVariantPlan('new-variant')).toBe(false);
        expect(currentTargetVariant(input({ isDirty: true }))).toBe(7);
        expect(revertsOnLeave('update-current')).toBe(true);
        expect(canRevertChanges('update-current', true, true)).toBe(true);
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
        expect(issueSubmitLabel('update-current')).toBe('Изменить текущий вариант и выставить');
        expect(NEW_VARIANT_SUBMIT_LABEL).toBe('Сохранить как новый вариант и выставить');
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
