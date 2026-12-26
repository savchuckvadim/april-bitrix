import { describe, expect, it } from 'vitest';
import { decideIssuePlan, type InvoiceIssuePlanInput } from '../invoice-issue-plan.util';
import { cancelOnSubmit, isCancelOldChecked, variantUpdateWarning } from '../variant-update.util';

describe('«Аннулировать прежний неоплаченный счёт» по умолчанию', () => {
    it('«Изменить текущий вариант»: отметка стоит — это исправление ошибки', () => {
        expect(isCancelOldChecked({ mark: null, choiceKey: 'g', plan: 'update-current' })).toBe(true);
    });

    it('счёт по варианту как есть: снята, как раньше', () => {
        expect(isCancelOldChecked({ mark: null, choiceKey: 'g', plan: 'current' })).toBe(false);
    });

    it('отметка для этих наборов важнее умолчания; для других наборов — умолчание', () => {
        expect(isCancelOldChecked({ mark: { key: 'g', checked: false }, choiceKey: 'g', plan: 'update-current' })).toBe(false);
        expect(isCancelOldChecked({ mark: { key: 'g', checked: true }, choiceKey: 'g', plan: 'current' })).toBe(true);
        expect(isCancelOldChecked({ mark: { key: 'g', checked: false }, choiceKey: 'g+1', plan: 'update-current' })).toBe(true);
    });
});

describe('что уходит с нажатой кнопкой (cancelOnSubmit)', () => {
    const candidates = [{ id: 'inv-old' }];

    it('счёт к тому же варианту: отметка фиксируется, счета уходят на аннулирование', () => {
        expect(cancelOnSubmit({ plan: 'update-current', mark: null, choiceKey: 'g', candidates })).toEqual({
            mark: { key: 'g', checked: true },
            cancelInvoiceIds: ['inv-old'],
        });
    });

    it('отметку сняли — счета остаются, снятая отметка тоже фиксируется', () => {
        expect(
            cancelOnSubmit({ plan: 'update-current', mark: { key: 'g', checked: false }, choiceKey: 'g', candidates }),
        ).toEqual({ mark: { key: 'g', checked: false }, cancelInvoiceIds: [] });
    });

    it('новый вариант прежние счета не трогает, отметку не меняет', () => {
        const mark = { key: 'g', checked: true };
        expect(cancelOnSubmit({ plan: 'new-variant', mark, choiceKey: 'g', candidates })).toEqual({
            mark,
            cancelInvoiceIds: [],
        });
    });

    it('отказ после записи варианта: план формы стал «как есть», повтор несёт те же счета', () => {
        const opened: InvoiceIssuePlanInput = {
            hadBuild: true,
            hasVariantSmart: true,
            openVariantSmartId: 102,
            matchedVariantSmartId: null,
            variantRecordsCount: 1,
            isNewVariantPending: false,
            isDirty: true,
        };
        // нажали «Изменить текущий вариант и выставить»
        const first = cancelOnSubmit({ plan: decideIssuePlan(opened), mark: null, choiceKey: 'g', candidates });
        expect(first.cancelInvoiceIds).toEqual(['inv-old']);

        // вариант записан (commit), счёт отказал: правок больше нет, кнопка одна — «Выставить счёт»
        const afterCommit = decideIssuePlan({ ...opened, isDirty: false });
        expect(afterCommit).toBe('current');
        // без закреплённой отметки умолчание «как есть» — снята: тело другое, ключ операции новый
        expect(isCancelOldChecked({ mark: null, choiceKey: 'g', plan: afterCommit })).toBe(false);
        const retry = cancelOnSubmit({ plan: afterCommit, mark: first.mark, choiceKey: 'g', candidates });
        expect(retry.cancelInvoiceIds).toEqual(first.cancelInvoiceIds);
    });
});

describe('строка о неоплаченных счетах затронутых наборов', () => {
    it('один счёт, несколько, ни одного', () => {
        expect(variantUpdateWarning([{ number: '12' }])).toBe(
            'По варианту уже выставлен счёт № 12: если его не аннулировать, в журнале он получит пометку «Состав счёта расходится с нынешним набором».',
        );
        expect(variantUpdateWarning([{ number: '12' }, { number: '13' }])).toBe(
            'По варианту уже выставлены счета № 12, 13: если их не аннулировать, в журнале они получат пометку «Состав счёта расходится с нынешним набором».',
        );
        expect(variantUpdateWarning([])).toBeNull();
    });
});
