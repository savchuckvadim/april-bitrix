import { describe, expect, it } from 'vitest';
import {
    invoicesTabFrom,
    parseInvoiceReturn,
    withReturnPoint,
    ROUTE_KONSTRUCTOR,
} from '@/modules/shared/lib/routing';
import { canIssueFirst, hasIssueBaseline, issuePlanHadBuild, type IssuePlanBuildInput } from '../express-baseline.util';
import { decideIssuePlan, revertsOnLeave, type InvoiceIssuePlanInput } from '../invoice-issue-plan.util';

type Variants = Pick<IssuePlanBuildInput, 'hasVariantSmart' | 'variantRecordsCount' | 'openVariantSmartId'> &
    Pick<InvoiceIssuePlanInput, 'matchedVariantSmartId' | 'isNewVariantPending' | 'isDirty'>;

const NO_SMART: Variants = {
    hasVariantSmart: false,
    variantRecordsCount: 0,
    openVariantSmartId: null,
    matchedVariantSmartId: null,
    isNewVariantPending: false,
    isDirty: false,
};
const WITH_SMART: Variants = { ...NO_SMART, hasVariantSmart: true };
/** После commit со смартом: первый вариант заведён и открыт */
const FIRST_OPEN: Variants = { ...WITH_SMART, variantRecordsCount: 1, openVariantSmartId: 7 };
/** Тот же вариант менеджер закрыл и вернулся к форме */
const FIRST_CLOSED: Variants = { ...WITH_SMART, variantRecordsCount: 1, openVariantSmartId: null };

/** План формы в той же связке, что у useInvoiceIssue: базовая сборка, строка, флаг, варианты. */
const planOf = (session: { baselineHadBuild: boolean; isExpressActive: boolean }, variants: Variants) =>
    decideIssuePlan({
        ...variants,
        hadBuild: issuePlanHadBuild({ ...session, ...variants, hasMainRow: true }),
    });

const OPENED = { baselineHadBuild: false, isExpressActive: true };
const COMMITTED = { baselineHadBuild: true, isExpressActive: true };
const ISSUED = { baselineHadBuild: true, isExpressActive: false };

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
        expect(planOf(OPENED, NO_SMART)).toBe('first');
        expect(planOf(COMMITTED, { ...NO_SMART, isDirty: true })).toBe('first');
    });

    it('портал со смартом: после commit вариант открыт и правки есть — first, без нового варианта', () => {
        expect(planOf(OPENED, WITH_SMART)).toBe('first');
        expect(planOf(COMMITTED, { ...FIRST_OPEN, isDirty: true })).toBe('first');
    });

    it('счёт выдан — флаг снят: «Выставить ещё» без смарта — current, со смартом — по открытому варианту', () => {
        expect(planOf(ISSUED, NO_SMART)).toBe('current');
        expect(planOf(ISSUED, FIRST_OPEN)).toBe('current');
    });

    it('после отказа выдачи уход с формы правки не откатывает, пока экспресс не завершён', () => {
        expect(revertsOnLeave(planOf(COMMITTED, { ...NO_SMART, isDirty: true }))).toBe(false);
        expect(revertsOnLeave(planOf(COMMITTED, { ...FIRST_OPEN, isDirty: true }))).toBe(false);
        expect(revertsOnLeave(planOf(ISSUED, { ...FIRST_OPEN, isDirty: true }))).toBe(true);
    });
});

describe('first при флаге — только когда выполним', () => {
    it('выполним: без смарта, без вариантов или с открытым вариантом', () => {
        expect(canIssueFirst(NO_SMART)).toBe(true);
        expect(canIssueFirst(WITH_SMART)).toBe(true);
        expect(canIssueFirst(FIRST_OPEN)).toBe(true);
        expect(canIssueFirst(FIRST_CLOSED)).toBe(false);
    });

    it('вариант заведён и закрыт: план как у обычной формы, тупика «Вариант не создан» нет', () => {
        // совпала с незавершённым вариантом — счёт к нему
        expect(planOf(COMMITTED, { ...FIRST_CLOSED, matchedVariantSmartId: 7 })).toBe('current');
        // не совпала — новый вариант
        expect(planOf(COMMITTED, FIRST_CLOSED)).toBe('new-variant');
        // форма открыта уже при закрытом варианте (базовой сборки нет): строка в памяти — сборка сделки
        expect(planOf(OPENED, FIRST_CLOSED)).toBe('new-variant');
    });
});

describe('режим формы решает флаг экспресса: путь через вкладку «Счета»', () => {
    it('экспресс → шапка «Счета» → «Выставить счёт»: форма из вкладки идёт планом first на обоих порталах', () => {
        const journalFrom = invoicesTabFrom('/express/invoice', '');
        expect(journalFrom).toBe(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE);
        const formUrl = withReturnPoint('/invoices/new', ROUTE_KONSTRUCTOR.INVOICES, ROUTE_KONSTRUCTOR.EXPRESS_INVOICE);
        expect(parseInvoiceReturn(new URL(formUrl, 'https://k.local').searchParams)).toEqual({
            from: ROUTE_KONSTRUCTOR.INVOICES,
            back: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE,
        });
        // форма сделки (/invoices/new) открыта со строкой из «Параметров», флаг стоит
        const baselineHadBuild = hasIssueBaseline({ isExpressActive: true, hasMainRow: true });
        expect(planOf({ baselineHadBuild, isExpressActive: true }, NO_SMART)).toBe('first');
        expect(planOf({ baselineHadBuild, isExpressActive: true }, WITH_SMART)).toBe('first');
    });
});
