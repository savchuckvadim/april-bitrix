import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { periodBuildOf } from '../../../complect-variant/lib/period-build.util';
import { complectVariantActions, complectVariantReducer } from '../../../complect-variant/model/ComplectVariantSlice';
import { COMPLECT_MODE, type ComplectMode } from '../../../complect-variant/model/dto';
import {
    OPEN_VARIANT_ID,
    OTHER_VARIANT_ID,
    twoVariantRecords,
    unitItems,
} from '../../../contract-document/lib/__fixtures__/contract-units-state';
import { contractDocumentActions } from '../../../contract-document/model/ContractDocumentSlice';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { recordOf, snapshotRowsOf, variantCatalog } from '../../../offer-document/lib/__fixtures__/variant-records';
import { oneGarantGeneral, rootStateWithVariants } from '../../../offer-document/lib/__fixtures__/variants-state';
import { rowDocName, type RowSet } from '../../../row-set';
import { serviceOfferActions, serviceOfferReducer } from '../../../service-offer';
import { parseSnapshotV2 } from '../../../snapshot';
import { withContractActions, withSpecification, withUnitSpecification } from '../__fixtures__/supply-specification';
import { buildInitSupplyRequest, buildSupplyReportGenerateRequest } from '../build-supply-report-request';
import { selectOpenSpecificationUnit } from '../supply-specification';

/**
 * Проданные наборы в отчёте о поставке и заявке RPA: варианты по тому же
 * правилу, что в договоре, у каждого комплекта набора свои строка цены,
 * наполнение и Legal Tech.
 */

/** «Бухгалтер» с ЧекДоком в комплекте и «Юрист» без Legal Tech. */
const twoComplects = (): RowSet =>
    syncedGeneral([
        garantRowOf('general_main', 'main', 'buh', compositionOf('buh', { lt: ['ltcheckdoc'], ltInPacket: [] })),
        garantRowOf('general_additional', 'additional', 'ur', compositionOf('ur', { lt: [], ltInPacket: [] })),
    ]);

const REJECTED_VARIANT_ID = 203;
const THIRD_VARIANT_ID = 204;

interface SaleOptions {
    general?: RowSet;
    openVariantSmartId?: number | null;
    /** Элементы и записи сделки; по умолчанию открытый 201 и второй 202 */
    records?: ReturnType<typeof twoVariantRecords>;
}

const saleOf = (
    mode: ComplectMode,
    { general = oneGarantGeneral(), openVariantSmartId = OPEN_VARIANT_ID, records = twoVariantRecords() }: SaleOptions = {},
): RootState =>
    rootStateWithVariants(
        records,
        [...unitItems, { id: THIRD_VARIANT_ID, title: 'Кадровику', stageId: 'DT1:NEW' }],
        general,
        { mode, openVariantSmartId },
    );

const reportRequest = (state: RootState) => buildSupplyReportGenerateRequest(state);
const reportVariants = (state: RootState) => reportRequest(state)?.variants;
const supplyVariants = (state: RootState) => buildInitSupplyRequest(state, 'https://file', [])?.variants;

type Variants = ReturnType<typeof reportVariants>;

const setsOf = (variants: Variants) => variants?.map(({ variantSmartId, title }) => [variantSmartId, title]);
const iblocksOf = (variants: Variants): unknown[] =>
    (variants ?? []).map(variant => variant.contractSpecificationState?.items[0]?.value);

const OPEN_SET = [OPEN_VARIANT_ID, 'Бухгалтеру'];
const OTHER_SET = [OTHER_VARIANT_ID, 'Юристу'];
const TOGETHER_MODES = [COMPLECT_MODE.single_contract, COMPLECT_MODE.multi_contract];

describe('проданные наборы: какие уходят в отчёт и заявку', () => {
    it('открытый вариант с одним комплектом: отчёт из полей запроса, заявке нужна ссылка на вариант', () => {
        const state = withSpecification(saleOf(COMPLECT_MODE.compare));

        expect(reportRequest(state)).not.toBeNull();
        expect(reportVariants(state)).toBeUndefined();
        expect(setsOf(supplyVariants(state))).toEqual([OPEN_SET]);
    });

    it.each(TOGETHER_MODES)('варианты проданы вместе (%s): в отчёте и заявке одни и те же', mode => {
        const state = saleOf(mode);

        expect(setsOf(reportVariants(state))).toEqual([OPEN_SET, OTHER_SET]);
        expect(setsOf(supplyVariants(state))).toEqual([OPEN_SET, OTHER_SET]);
        expect(buildInitSupplyRequest(state, 'https://file', [])?.compositionMode).toBe(mode);
    });

    it('сборка на экране в продаже не участвует: печатаются проданные варианты', () => {
        const state = withSpecification(
            saleOf(COMPLECT_MODE.multi_contract, {
                records: [...twoVariantRecords(), recordOf(3, REJECTED_VARIANT_ID, 'buh'), recordOf(4, THIRD_VARIANT_ID, 'buh')],
                openVariantSmartId: REJECTED_VARIANT_ID,
            }),
        );

        expect(setsOf(reportVariants(state))).toEqual([OPEN_SET, OTHER_SET, [THIRD_VARIANT_ID, 'Кадровику']]);
        expect(setsOf(supplyVariants(state))).toEqual(setsOf(reportVariants(state)));
    });

    it('участник один, и он не открыт: идёт сборка на экране, как в договоре', () => {
        const state = withSpecification(
            saleOf(COMPLECT_MODE.multi_contract, {
                records: [recordOf(2, OTHER_VARIANT_ID, 'ur')],
                openVariantSmartId: null,
            }),
        );

        expect(reportRequest(state)).not.toBeNull();
        expect(reportVariants(state)).toBeUndefined();
        expect(supplyVariants(state)).toBeUndefined();
    });

    it.each(Object.values(COMPLECT_MODE))('открыт отклонённый вариант, незакрытый один (%s): отчёта нет', mode => {
        const records = [recordOf(2, OTHER_VARIANT_ID, 'ur'), recordOf(3, REJECTED_VARIANT_ID, 'buh')];

        expect(reportRequest(saleOf(mode, { records, openVariantSmartId: REJECTED_VARIANT_ID }))).toBeNull();
    });

    it('сборка без варианта: набор есть, ссылки на вариант нет', () => {
        const state = saleOf(COMPLECT_MODE.compare, {
            general: twoComplects(),
            records: [recordOf(3, REJECTED_VARIANT_ID, 'buh')],
            openVariantSmartId: null,
        });

        expect(setsOf(reportVariants(state))).toEqual([[null, '']]);
        expect(setsOf(supplyVariants(state))).toEqual([[null, '']]);
    });

    it('сделка без вариантов: один комплект описан запросом, несколько идут набором', () => {
        const single = withSpecification(rootStateWith(oneGarantGeneral()));
        expect(reportVariants(single)).toBeUndefined();
        expect(supplyVariants(single)).toBeUndefined();

        const several = withSpecification(rootStateWith(twoComplects()));
        expect(reportVariants(several)?.map(({ complects }) => complects?.length)).toEqual([2]);
        expect(supplyVariants(several)?.map(({ complects }) => complects?.length)).toEqual([2]);
    });
});

/** Товары с ценами и итог: по ним видно, чей набор ушёл в документ. */
const goodsOf = (variants: Variants) =>
    variants?.map(({ rows, total }) => ({
        rows: rows.map(({ name, price }) => [name, price.sum]),
        total: total.price.sum,
    }));
const goodsOfSet = ({ rows }: RowSet) => ({
    rows: rows.map(row => [rowDocName(row), row.price.sum]),
    total: Number(rows.reduce((sum, row) => sum + row.price.sum, 0).toFixed(2)),
});

/** «Юрист» с платным пакетом Legal Tech и «Профессионал» без Legal Tech. */
const twoComplectsWithPacket = (): RowSet =>
    syncedGeneral([
        garantRowOf('general_main', 'main', 'ur', compositionOf('ur', { lt: ['ltsut'], ltInPacket: ['ltdisk', 'ltconnect'] })),
        garantRowOf('general_additional', 'additional', 'professional', compositionOf('professional', { lt: [], ltInPacket: [] })),
    ]);

describe('проданные наборы: содержимое каждого варианта', () => {
    // виды договора уходят с отметкой времени сборки: иначе два запроса подряд различались бы на миллисекунду
    beforeEach(() => {
        vi.setSystemTime(new Date('2026-12-31T12:00:00Z'));
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it.each(TOGETHER_MODES)('свои товары, сумма и Legal Tech, в отчёте и заявке одинаковые (%s)', mode => {
        const [open, other] = [twoComplects(), twoComplectsWithPacket()];
        const state = saleOf(mode, {
            general: open,
            // запись открытого варианта отстала: его набор берётся с экрана
            records: [recordOf(1, OPEN_VARIANT_ID, 'ur'), recordOf(2, OTHER_VARIANT_ID, 'ur', snapshotRowsOf(other))],
        });
        const variants = reportVariants(state);

        expect(goodsOf(variants)).toEqual([goodsOfSet(open), goodsOfSet(other)]);
        expect(variants?.map(({ lt }) => [lt?.freeServices.length, lt?.paidPackets?.length])).toEqual([
            [1, 0],
            [1, 1],
        ]);
        expect(variants?.map(({ complects }) => complects?.map(({ lt }) => lt?.paidPackets?.length))).toEqual([
            [0, 0],
            [1, 0],
        ]);
        expect(supplyVariants(state)).toEqual(variants);
    });

    it('следующий период отдела сервиса: у варианта в нём свой набор, в отчёт и заявку идёт он', () => {
        const next = twoComplectsWithPacket();
        const opened = serviceOfferActions.periodOpened({ mode: 'smart', hasSnapshot: true, smartId: 77, fields: [], values: {} });
        const build = periodBuildOf(OTHER_VARIANT_ID, parseSnapshotV2(snapshotRowsOf(next))!, variantCatalog);
        const running = saleOf(COMPLECT_MODE.multi_contract);
        const state: RootState = {
            ...running,
            app: { ...running.app, department: APP_DEP.SERVICE },
            serviceOffer: serviceOfferReducer(running.serviceOffer, opened),
            complectVariant: [opened, complectVariantActions.keepPeriodBuild(build)].reduce(
                complectVariantReducer,
                running.complectVariant,
            ),
        };

        expect(goodsOf(reportVariants(running))?.[1]).not.toEqual(goodsOfSet(next));
        expect(goodsOf(reportVariants(state))).toEqual([goodsOfSet(running.rowSet.general), goodsOfSet(next)]);
        expect(supplyVariants(state)).toEqual(reportVariants(state));
        expect(buildInitSupplyRequest(state, 'https://file', [])?.serviceSmartId).toBe(77);
    });
});

describe('проданные наборы: несколько комплектов в одном', () => {
    it('у комплекта свои строка цены, наполнение и Legal Tech', () => {
        const [variant] = reportVariants(saleOf(COMPLECT_MODE.compare, { general: twoComplects() })) ?? [];
        const [buh, ur] = variant?.complects ?? [];

        expect(variant?.complects).toHaveLength(2);
        expect([buh, ur].map(section => variant?.rows[section?.rowIndex ?? -1]?.name)).toEqual([
            buh?.title,
            ur?.title,
        ]);
        expect(buh?.lt?.freeServices).toHaveLength(1);
        expect(ur?.lt?.freeServices).toEqual([]);
    });

    it('набор свёрнут в одну строку: товары всё равно построчно', () => {
        const [variant] = reportVariants(rootStateWith({ ...twoComplects(), collapsed: true })) ?? [];

        expect(variant?.sets.general[0]?.show).toBe(true);
        expect(variant?.rows.length).toBeGreaterThan(1);
    });
});

describe('проданные наборы: спецификация', () => {
    const together = () => saleOf(COMPLECT_MODE.multi_contract);
    const topIblocks = (state: RootState) => reportRequest(state)?.contractSpecificationState.items[0]?.value;

    it('экран договора не открывали: у открытого варианта форма сборки, соседнюю соберёт бэк', () => {
        const state = withSpecification(together());

        expect(selectOpenSpecificationUnit(state)).toBeNull();
        expect(iblocksOf(reportVariants(state))).toEqual(['сборка на экране', undefined]);
        expect(reportVariants(state)?.[1]).not.toHaveProperty('contractSpecificationState');
    });

    it('у вариантов свои формы с экрана договора: каждая уходит со своим вариантом', () => {
        const state = [
            (current: RootState) => withSpecification(current),
            (current: RootState) => withUnitSpecification(current, OPEN_VARIANT_ID, 'первый'),
            (current: RootState) => withUnitSpecification(current, OTHER_VARIANT_ID, 'второй'),
        ].reduce((current, step) => step(current), together());

        expect(selectOpenSpecificationUnit(state)?.variantSmartId).toBe(OPEN_VARIANT_ID);
        expect(iblocksOf(reportVariants(state))).toEqual(['первый', 'второй']);
        expect(iblocksOf(supplyVariants(state))).toEqual(['первый', 'второй']);
        expect(topIblocks(state)).toBe('первый');
    });

    it('варианты больше не продаются вместе: форма варианта ждёт, идёт форма сборки', () => {
        const state = withUnitSpecification(
            withSpecification(saleOf(COMPLECT_MODE.compare)),
            OPEN_VARIANT_ID,
            'первый',
        );

        expect(selectOpenSpecificationUnit(state)).toBeNull();
        expect(topIblocks(state)).toBe('сборка на экране');
    });

    it('сборка с тех пор изменилась: прежние формы не уходят', () => {
        const state = withContractActions(
            withUnitSpecification(withSpecification(together()), OTHER_VARIANT_ID, 'второй'),
            contractDocumentActions.formStale(),
        );

        expect(iblocksOf(reportVariants(state))).toEqual([undefined, undefined]);
        expect(topIblocks(state)).toBeUndefined();
    });

    it('форма сборки не прочитана: вместо пустого наполнения уходит набор, и спецификацию соберёт бэк', () => {
        const state = rootStateWith(oneGarantGeneral());

        expect(setsOf(reportVariants(state))).toEqual([[null, '']]);
        expect(setsOf(supplyVariants(state))).toEqual([[null, '']]);
        expect(reportVariants(state)?.[0]).not.toHaveProperty('contractSpecificationState');
    });
});
