import { describe, expect, it } from 'vitest';
import { catalog, compositionOf, garantRowOf, bareGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import type { RowSet } from '../../../row-set';
import { generalOf } from '../__fixtures__/contract-general';
import { commonContractProblem, commonContractTermsOf, type CommonContractTerms } from '../common-contract-check.util';
import { buildContractTermPlan, type ContractTermPlanInput } from '../contract-term-plan.util';
import { summarizeContractUnit, type ContractUnit } from '../contract-units';

/** Варианты собираются одним договором, когда вид договора, число месяцев и вид поставки у них совпадают. */

const terms = (title: string, patch: Partial<CommonContractTerms> = {}): CommonContractTerms => ({
    title,
    contractCode: 'internet',
    contractName: 'Интернет-версия',
    termMonths: 12,
    isTermByDates: false,
    supplyType: 'internet',
    ...patch,
});

const unitOf = (key: string, title: string, general: RowSet): ContractUnit => ({
    key,
    variantSmartId: Number(key),
    title,
    isOpen: false,
    general,
    summary: summarizeContractUnit(catalog, general),
});

/** Условия варианта с планом срока, как их считает экран договора. */
const termsOfUnit = (unit: ContractUnit, input: Partial<ContractTermPlanInput> = {}): CommonContractTerms[] =>
    commonContractTermsOf(
        catalog,
        [unit],
        [
            {
                key: unit.key,
                title: unit.title,
                plan: buildContractTermPlan({
                    catalog,
                    general: unit.general,
                    clientType: 'org',
                    dealFields: {},
                    formMonths: null,
                    provider: null,
                    ...input,
                }),
            },
        ],
    );

describe('условия общего договора', () => {
    it('условия совпали: собрать можно', () => {
        expect(commonContractProblem([terms('А'), terms('Б')])).toBeNull();
    });

    it('разные виды договора: названы оба варианта с их договорами', () => {
        expect(
            commonContractProblem([terms('А'), terms('Б', { contractCode: 'lic', contractName: 'Лицензия' })]),
        ).toBe(
            'У вариантов разные виды договора: «А» Интернет-версия, «Б» Лицензия. Для одного договора выберите одинаковый.',
        );
    });

    it('разное число месяцев: названо у каждого, количество нужно одинаковое', () => {
        expect(commonContractProblem([terms('А'), terms('Б', { termMonths: 6 })])).toBe(
            'У вариантов разное число месяцев: «А» 12, «Б» 6. Для одного договора выберите одинаковое количество.',
        );
    });

    it('срок задают даты договора: подсказка заполнить их', () => {
        const byDates = { isTermByDates: true };
        expect(commonContractProblem([terms('А', byDates), terms('Б', { ...byDates, termMonths: 6 })])).toBe(
            'У вариантов разное число месяцев: «А» 12, «Б» 6. Заполните даты договора: срок станет общим.',
        );
    });

    it('разный вид поставки: назван по-русски, без поставки сказано «не указан»', () => {
        const problem = commonContractProblem([
            terms('А'),
            terms('Б', { supplyType: 'proxima' }),
            terms('В', { supplyType: '' }),
        ]);
        expect(problem).toBe(
            'У вариантов разный вид поставки: «А» интернет, «Б» проксима, «В» не указан. Для одного договора выберите одинаковый.',
        );
    });

    it('расхождений несколько: первым назван вид договора', () => {
        const problem = commonContractProblem([
            terms('А'),
            terms('Б', { contractCode: 'lic', contractName: 'Лицензия', termMonths: 6, supplyType: 'proxima' }),
        ]);
        expect(problem).toContain('разные виды договора');
        expect(problem).not.toContain('месяцев');
    });
});

describe('условия берутся из главной строки варианта и плана срока', () => {
    it('вид договора, число месяцев и вид поставки', () => {
        expect(termsOfUnit(unitOf('201', 'Бухгалтеру', generalOf('internet', 6)))).toEqual([
            {
                title: 'Бухгалтеру',
                contractCode: 'internet',
                contractName: catalog.contracts.byCode['internet']!.name,
                termMonths: 6,
                isTermByDates: false,
                supplyType: 'internet',
            },
        ]);
    });

    it('несколько лицензий на год: число лицензий срок не меняет', () => {
        const monthsOf = (quantity: number) =>
            termsOfUnit(unitOf('201', 'Бухгалтеру', generalOf('licYear', quantity)))[0]?.termMonths;
        expect([monthsOf(1), monthsOf(3)]).toEqual([12, 12]);
    });

    it('бюджетная организация с датами договора: срок по датам при любом количестве', () => {
        const dealFields = { contract_start: '2027-01-01', contract_end: '2027-12-31' };
        const termsOf = (quantity: number) =>
            termsOfUnit(unitOf('201', 'Бухгалтеру', generalOf('internet', quantity)), {
                clientType: 'org_state',
                dealFields,
            })[0];
        expect(termsOf(1)).toMatchObject({ termMonths: 12, isTermByDates: true });
        expect(termsOf(3)?.termMonths).toBe(12);
    });

    it('абонемент на год: срок задаёт сам абонемент', () => {
        const general = bareGeneral([garantRowOf('general_main', 'main', 'ur', compositionOf('ur'))]);
        expect(termsOfUnit(unitOf('202', 'Юристу', general))[0]).toMatchObject({
            contractCode: 'abonYear',
            termMonths: 12,
        });
    });

    it('варианта без главной строки или без плана срока в сравнении нет', () => {
        const empty: RowSet = { ...generalOf('internet'), rows: [] };
        expect(termsOfUnit(unitOf('203', 'Пустой', empty))).toEqual([]);
        expect(commonContractTermsOf(catalog, [unitOf('201', 'Бухгалтеру', generalOf('internet'))], [])).toEqual([]);
    });
});
