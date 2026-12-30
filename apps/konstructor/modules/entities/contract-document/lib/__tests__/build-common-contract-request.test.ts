import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { COMPLECT_MODE } from '../../../complect-variant/model/dto';
import { compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { recordOf, snapshotRowsOf } from '../../../offer-document/lib/__fixtures__/variant-records';
import {
    oneGarantGeneral,
    rootStateWithVariants,
    twoGarantGeneral,
} from '../../../offer-document/lib/__fixtures__/variants-state';
import type { RowSet } from '../../../row-set';
import { contractDocumentActions, contractDocumentReducer } from '../../model/ContractDocumentSlice';
import type { ContractSpecificationItem } from '../../model/dto';
import { OPEN_VARIANT_ID, OTHER_VARIANT_ID, contractUnitsState, twoVariantRecords, unitItems } from '../__fixtures__/contract-units-state';
import { buildCommonContractRequest } from '../build-common-contract-request';
import { buildContractGenerateRequest } from '../build-contract-request';

/** Один запрос на все варианты: общее с экрана, у каждого варианта своё. */

const specItem = (value: string): ContractSpecificationItem => ({
    type: 'string',
    name: 'Комплект',
    isRequired: false,
    includes: [],
    group: 'specification',
    isActive: true,
    isDisable: false,
    order: 1,
    value,
    code: 'complect_name',
});

const { single_contract: SINGLE_CONTRACT } = COMPLECT_MODE;

/** Общий договор: открытый вариант «Бухгалтер», второй из слепка «Юрист»; номер, даты и форма второго заданы. */
const commonState = (): RootState => {
    const base = contractUnitsState(SINGLE_CONTRACT, twoVariantRecords());
    const contractDocument = [
        contractDocumentActions.setContractNumber(' 15/А '),
        contractDocumentActions.setDealFieldsDefaults({ contract_start: '2027-01-01', contract_end: '2027-12-31' }),
        contractDocumentActions.unitFormLoaded({
            key: String(OTHER_VARIANT_ID),
            contractForm: [],
            specification: [specItem('Юрист с правкой')],
        }),
    ].reduce(contractDocumentReducer, base.contractDocument);
    return { ...base, contractDocument };
};

const requireRequest = (state: RootState) => {
    const request = buildCommonContractRequest(state);
    if (!request) throw new Error('запрос не собрался');
    return request;
};

const variantsOf = (state: RootState) => requireRequest(state).variants ?? [];

/** Общий договор, где у открытого варианта свой набор строк. */
const stateWithOpen = (open: RowSet, other: RowSet = oneGarantGeneral()): RootState =>
    rootStateWithVariants(
        [recordOf(1, OPEN_VARIANT_ID, 'buh'), recordOf(2, OTHER_VARIANT_ID, 'buh', snapshotRowsOf(other))],
        unitItems,
        open,
        { mode: SINGLE_CONTRACT, openVariantSmartId: OPEN_VARIANT_ID },
    );

describe('запрос общего договора', () => {
    it('верхний уровень — первый вариант с номером, датами и сроком экрана', () => {
        const state = commonState();
        const request = requireRequest(state);
        const live = buildContractGenerateRequest(state)!;
        expect(request).toMatchObject({
            dealId: '129487',
            providerId: 1,
            contractNumber: '15/А',
            contractStart: '2027-01-01',
            contractEnd: '2027-12-31',
            contractMonths: 12,
            contractType: live.contractType,
            salesFlow: true,
        });
        expect(request.rows).toHaveLength(live.rows.length);
        expect(request.total.shortName).toBe(live.total.shortName);
    });

    it('каждый участник идёт своим вариантом: название, строки, итог, наполнение, поставка', () => {
        const [first, second] = variantsOf(commonState());
        expect([first?.variantSmartId, second?.variantSmartId]).toEqual([OPEN_VARIANT_ID, OTHER_VARIANT_ID]);
        expect([first?.title, second?.title]).toEqual(['Бухгалтеру', 'Юристу']);
        expect(first?.total.shortName).not.toBe(second?.total.shortName);
        expect(JSON.stringify(first?.complect)).not.toBe(JSON.stringify(second?.complect));
        for (const variant of [first, second]) {
            expect(variant?.rows.length).toBeGreaterThan(0);
            expect(variant?.sets).toBeDefined();
            expect(variant?.supply.type).toBe('internet');
        }
    });

    it('регионы у каждого варианта свои', () => {
        const withRegion = (region: string) =>
            syncedGeneral([
                garantRowOf('general_main', 'main', 'buh', compositionOf('buh', { infoblocks: ['reg'], regions: [region] })),
            ]);
        const variants = variantsOf(stateWithOpen(withRegion('stv'), withRegion('spb')));
        expect(variants.map(variant => variant.regions?.inComplect.map(region => region.name))).toEqual([
            ['stv'],
            ['spb'],
        ]);
    });

    it('спецификация у каждого своя; пока форма не загружена, поля нет и строки берёт бэк', () => {
        const [first, second] = variantsOf(commonState());
        expect(first).not.toHaveProperty('contractSpecificationState');
        expect(second?.contractSpecificationState?.items.map(item => item.value)).toEqual(['Юрист с правкой']);
    });

    it('несколько Гарантов в варианте: разделы с местом строки только у него', () => {
        const [first, second] = variantsOf(stateWithOpen(twoGarantGeneral()));
        expect(first?.complects?.map(section => section.rowIndex)).toEqual([0, 1]);
        expect(second).not.toHaveProperty('complects');
    });

    it('поставщик не выбран: запроса нет', () => {
        const state = commonState();
        expect(
            buildCommonContractRequest({ ...state, documentProvider: { ...state.documentProvider, current: null } }),
        ).toBeNull();
    });

    it('вариантов нет: запроса нет', () => {
        expect(buildCommonContractRequest(contractUnitsState(COMPLECT_MODE.compare, twoVariantRecords()))).toBeNull();
    });
});
