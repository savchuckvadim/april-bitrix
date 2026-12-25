import { describe, expect, it } from 'vitest';
import {
    invoicesTabFrom,
    parseInvoiceReturn,
    withReturnPoint,
    ROUTE_KONSTRUCTOR,
} from '@/modules/shared/lib/routing';
import { hasIssueBaseline, issuePlanHadBuild } from '../express-baseline.util';
import { decideIssuePlan, revertsOnLeave, type InvoiceIssuePlanInput } from '../invoice-issue-plan.util';

type Portal = Omit<InvoiceIssuePlanInput, 'hadBuild'>;

const NO_SMART: Portal = {
    hasVariantSmart: false,
    openVariantSmartId: null,
    matchedVariantSmartId: null,
    variantRecordsCount: 0,
    isNewVariantPending: false,
    isDirty: false,
};
const WITH_SMART: Portal = { ...NO_SMART, hasVariantSmart: true };

/** План формы: базовая сборка (снята на открытии или записана) и флаг экспресса. */
const planOf = (baselineHadBuild: boolean, isExpressActive: boolean, portal: Portal) =>
    decideIssuePlan({ ...portal, hadBuild: issuePlanHadBuild({ baselineHadBuild, isExpressActive }) });

describe('базовая сборка формы при экспресс-счёте', () => {
    it('экспресс идёт: строка из «Параметров» сборкой сделки не считается', () => {
        expect(hasIssueBaseline({ isExpressActive: true, hasMainRow: true })).toBe(false);
    });

    it('экспресса нет: строка в памяти — сборка сделки', () => {
        expect(hasIssueBaseline({ isExpressActive: false, hasMainRow: true })).toBe(true);
        expect(hasIssueBaseline({ isExpressActive: false, hasMainRow: false })).toBe(false);
    });
});

describe('план экспресс-счёта до первой выдачи и после неё', () => {
    it('портал без смарта: открытие — first; слепок записан, выдача упала, тело изменилось — снова first', () => {
        // открытие: флаг стоит, базовой сборки нет
        expect(planOf(false, true, NO_SMART)).toBe('first');
        // commit: базовая сборка записана, флаг стоит до успешной выдачи; правки после отказа
        expect(planOf(true, true, { ...NO_SMART, isDirty: true })).toBe('first');
    });

    it('портал со смартом: после commit вариант открыт и правки есть — всё равно first, без нового варианта', () => {
        expect(planOf(false, true, WITH_SMART)).toBe('first');
        const afterCommit = { ...WITH_SMART, openVariantSmartId: 7, variantRecordsCount: 1, isDirty: true };
        expect(planOf(true, true, afterCommit)).toBe('first');
    });

    it('счёт выдан — флаг снят: «Выставить ещё» без смарта — current, со смартом — по открытому варианту', () => {
        expect(planOf(true, false, NO_SMART)).toBe('current');
        expect(planOf(true, false, { ...WITH_SMART, openVariantSmartId: 7, variantRecordsCount: 1 })).toBe('current');
    });

    it('после отказа выдачи уход с формы правки не откатывает, пока экспресс не завершён', () => {
        // «К полной сборке» после записанного слепка и упавшей выдачи
        expect(revertsOnLeave(planOf(true, true, { ...NO_SMART, isDirty: true }))).toBe(false);
        expect(revertsOnLeave(planOf(true, true, { ...WITH_SMART, openVariantSmartId: 7, isDirty: true }))).toBe(false);
        // счёт выдан: обычная форма снова откатывает невыданные правки
        expect(revertsOnLeave(planOf(true, false, { ...WITH_SMART, openVariantSmartId: 7, variantRecordsCount: 1, isDirty: true }))).toBe(true);
    });
});

describe('режим формы решает флаг экспресса: путь через вкладку «Счета»', () => {
    it('экспресс → шапка «Счета» → «Выставить счёт»: форма из вкладки идёт планом first на обоих порталах', () => {
        // шапка с /express/invoice открывает вкладку с шагом экспресса
        const journalFrom = invoicesTabFrom('/express/invoice', '');
        expect(journalFrom).toBe(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE);
        // кнопка вкладки ведёт на форму с её шагом
        const formUrl = withReturnPoint('/invoices/new', ROUTE_KONSTRUCTOR.INVOICES, ROUTE_KONSTRUCTOR.EXPRESS_INVOICE);
        expect(parseInvoiceReturn(new URL(formUrl, 'https://k.local').searchParams)).toEqual({
            from: ROUTE_KONSTRUCTOR.INVOICES,
            back: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE,
        });
        // форма сделки (/invoices/new) открыта со строкой из «Параметров», флаг стоит
        const baselineHadBuild = hasIssueBaseline({ isExpressActive: true, hasMainRow: true });
        expect(planOf(baselineHadBuild, true, NO_SMART)).toBe('first');
        expect(planOf(baselineHadBuild, true, WITH_SMART)).toBe('first');
    });
});
