import { describe, expect, it } from 'vitest';
import type { ComplectVariantRecordDto } from '@/modules/entities/complect-variant';
import {
    catalog,
    compositionOf,
    comparisonRowOf,
    garantRowOf,
    syncedAlternative,
    syncedGeneral,
} from '@/modules/entities/document-payload/lib/__fixtures__/two-garant-set';
import { buildDocBody, type DocBody } from '@/modules/entities/document-payload/lib/build-doc-body';
import type { DealInvoice } from '@/modules/entities/deal-invoice';
import { makeInvoice } from '@/modules/entities/deal-invoice/lib/__tests__/fixtures';
import { buildTotalRow, createSet, type RowSet } from '@/modules/entities/row-set';
import { createCurrentSetResolver, type CurrentSetSources } from '../current-invoice-set.util';
import { resolveInvoiceFreshness } from '../is-invoice-current.util';

/**
 * Паритет с бэком. Набор собирается настоящим кодом, которым фронт строит
 * запрос документов (`buildDocBody`). «Счёт» строится так, как бэк пишет его в
 * журнал (`buildInvoiceMeta` и `collectSetRows`): все массивы `set.rows`
 * подряд, `price.quantity`, `price.sum`, итог `total[0].price.sum`,
 * поставка и вид договора из тела запроса; при чтении журнала строки без
 * названия отбрасываются (`to-issued-invoice`). Резолвер здесь не участвует в
 * построении «счёта».
 */
const backendInvoice = (
    body: DocBody,
    setKind: 'general' | 'alternative',
    setIndex: number,
    patch: Partial<DealInvoice> = {},
): DealInvoice => {
    const set = body.sets[setKind][setIndex]!;
    const written = Object.values(set.rows).flatMap(group => (Array.isArray(group) ? group : []));
    const rows = written
        .map(row => ({ name: row.name, quantity: row.price?.quantity ?? 0, sum: row.price?.sum ?? 0 }))
        .filter(row => row.name.trim() !== '');
    const total = set.total?.[0]?.price?.sum;
    return makeInvoice({
        setKind,
        setIndex,
        rows,
        sum: typeof total === 'number' ? total : written.reduce((acc, row) => acc + (row.price?.sum ?? 0), 0),
        supplyTitle: body.supply.name,
        contractType: body.contractType,
        ...patch,
    });
};

const mainRow = (complectCode = 'buh') =>
    garantRowOf('r1', 'main', complectCode, compositionOf(complectCode, { consalting: 'sovex', star: true }));

const bodyOf = (general: RowSet, alternative: RowSet[] = []): DocBody => {
    const body = buildDocBody({ catalog, general, alternative });
    if (!body) throw new Error('набор не печатается');
    return body;
};

const sourcesOf = (
    general: RowSet,
    alternative: RowSet[] = [],
    patch: Partial<CurrentSetSources> = {},
): CurrentSetSources => ({
    catalog,
    live: { regionCode: 'stv', general, alternative },
    openVariantSmartId: 7,
    records: [],
    hasVariantSmart: true,
    ...patch,
});

const freshnessOf = (sources: CurrentSetSources, invoice: DealInvoice) =>
    resolveInvoiceFreshness(invoice, createCurrentSetResolver(sources));

const recordOf = (variantSmartId: number, general: RowSet, alternative: RowSet[]) =>
    ({
        id: variantSmartId,
        variantSmartId,
        rows: JSON.stringify({
            schemaVersion: 2,
            dealId: 1,
            domain: 'p',
            userId: null,
            serviceSmartId: null,
            regionCode: 'stv',
            contractCode: null,
            supplyCode: null,
            general,
            alternative,
            templateId: null,
            savedAt: '2026-12-16',
        }),
    }) as unknown as ComplectVariantRecordDto;

describe('паритет с журналом бэка: счёт, собранный как на бэке, актуален', () => {
    it('основной набор', () => {
        const general = syncedGeneral([mainRow()]);
        const invoice = backendInvoice(bodyOf(general), 'general', 0);
        expect(invoice.rows.length).toBeGreaterThan(1);
        expect(freshnessOf(sourcesOf(general), invoice)).toBe('current');
    });

    it('набор для сравнения чужого варианта: сборка из записи варианта', () => {
        const general = syncedGeneral([mainRow()]);
        const alternative = syncedAlternative('alt1', [comparisonRowOf('c1', 'alt1', 'expert', undefined)]);
        const invoice = backendInvoice(bodyOf(general, [alternative]), 'alternative', 0, { variantSmartId: 9 });
        const sources = sourcesOf(createSet('general', 'general'), [], {
            openVariantSmartId: 7,
            records: [recordOf(9, general, [alternative])],
        });
        expect(freshnessOf(sources, invoice)).toBe('current');
    });

    it('ручной итог набора: итог счёта берётся из «Итого»', () => {
        const base = syncedGeneral([mainRow()]);
        const total = buildTotalRow(base)!;
        const general: RowSet = {
            ...base,
            totalPrice: { ...total.price, current: 12345, sum: 12345 },
        };
        const invoice = backendInvoice(bodyOf(general), 'general', 0);
        expect(invoice.sum).toBe(12345);
        expect(freshnessOf(sourcesOf(general), invoice)).toBe('current');
    });

    it('бесплатные строки (СТАР) идут в сравнение с нулевой суммой', () => {
        const base = syncedGeneral([mainRow()]);
        const last = base.rows[base.rows.length - 1]!;
        const general: RowSet = {
            ...base,
            rows: [
                ...base.rows.slice(0, -1),
                { ...last, isFree: true, price: { ...last.price, current: 0, sum: 0 } },
            ],
        };
        expect(general.rows.some(row => row.isFree)).toBe(true);
        const invoice = backendInvoice(bodyOf(general), 'general', 0);
        expect(freshnessOf(sourcesOf(general), invoice)).toBe('current');
    });

    it('строка с пустым названием: бэк её отбрасывает, фронт тоже', () => {
        const base = syncedGeneral([mainRow()]);
        const last = base.rows[base.rows.length - 1]!;
        const general: RowSet = {
            ...base,
            rows: [...base.rows.slice(0, -1), { ...last, names: { ...last.names, name: '', alternativeName: null } }],
        };
        const written = Object.values(bodyOf(general).sets.general[0]!.rows).flat();
        const invoice = backendInvoice(bodyOf(general), 'general', 0);
        expect(invoice.rows).toHaveLength(written.length - 1);
        expect(freshnessOf(sourcesOf(general), invoice)).toBe('current');
    });
});

describe('расхождения', () => {
    it('правка набора после счёта: другая строка, количество или цена', () => {
        const general = syncedGeneral([mainRow()]);
        const invoice = backendInvoice(bodyOf(general), 'general', 0);
        const extended = syncedGeneral([mainRow(), garantRowOf('r2', 'additional', 'expert', undefined)]);
        expect(freshnessOf(sourcesOf(extended), invoice)).toBe('differs');
        const repriced: RowSet = {
            ...general,
            rows: general.rows.map((row, index) =>
                index === 0 ? { ...row, price: { ...row.price, sum: row.price.sum + 500 } } : row,
            ),
        };
        expect(freshnessOf(sourcesOf(repriced), invoice)).toBe('differs');
    });

    it('смена поставки или договора при тех же строках: «расходится»', () => {
        const general = syncedGeneral([mainRow()]);
        const invoice = backendInvoice(bodyOf(general), 'general', 0);
        expect(freshnessOf(sourcesOf(general), { ...invoice, supplyTitle: 'Другая поставка' })).toBe('differs');
        expect(freshnessOf(sourcesOf(general), { ...invoice, contractType: 'lic' })).toBe('differs');
    });

    it('в счёте нет поставки и договора: поля в сравнении не участвуют', () => {
        const general = syncedGeneral([mainRow()]);
        const invoice = backendInvoice(bodyOf(general), 'general', 0, { supplyTitle: null, contractType: null });
        expect(freshnessOf(sourcesOf(general), invoice)).toBe('current');
    });

    it('аннулированный и заменённый счёт метки не получают', () => {
        const general = syncedGeneral([mainRow()]);
        const invoice = backendInvoice(bodyOf(general), 'general', 0);
        expect(freshnessOf(sourcesOf(general), { ...invoice, status: 'cancelled' })).toBe('unknown');
        expect(freshnessOf(sourcesOf(general), { ...invoice, superseded: true })).toBe('unknown');
    });
});

describe('сравнить не с чем', () => {
    const general = syncedGeneral([mainRow()]);
    const invoice = backendInvoice(bodyOf(general), 'general', 0);

    it('вариант удалён, запись не разбирается, каталога нет, сборка пуста', () => {
        const other = { ...invoice, variantSmartId: 9 };
        expect(freshnessOf(sourcesOf(general), other)).toBe('unknown');
        const broken = { id: 9, variantSmartId: 9, rows: '{не json' } as unknown as ComplectVariantRecordDto;
        expect(freshnessOf(sourcesOf(general, [], { records: [broken] }), other)).toBe('unknown');
        expect(freshnessOf(sourcesOf(general, [], { catalog: null }), invoice)).toBe('unknown');
        expect(freshnessOf(sourcesOf(createSet('general', 'general')), invoice)).toBe('unknown');
    });

    it('набор для сравнения с таким номером исчез', () => {
        const altInvoice = { ...invoice, setKind: 'alternative' as const, setIndex: 0 };
        expect(freshnessOf(sourcesOf(general), altInvoice)).toBe('unknown');
    });

    it('счёт без варианта: на портале со смартом сравнить не с чем, без смарта сверяется с живой сборкой', () => {
        const noVariant = { ...invoice, variantSmartId: null };
        expect(freshnessOf(sourcesOf(general), noVariant)).toBe('unknown');
        const plain = sourcesOf(general, [], { hasVariantSmart: false, openVariantSmartId: null });
        expect(freshnessOf(plain, noVariant)).toBe('current');
        const empty = sourcesOf(createSet('general', 'general'), [], {
            hasVariantSmart: false,
            openVariantSmartId: null,
        });
        expect(freshnessOf(empty, noVariant)).toBe('unknown');
    });

    it('набор считается один раз на ключ', () => {
        const resolve = createCurrentSetResolver(sourcesOf(general));
        expect(resolve(invoice)).toBe(resolve(invoice));
    });
});
