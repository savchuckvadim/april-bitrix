import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { emptyCatalog } from '../../catalog/model/types';
import type { KRow, RowSet } from '../../row-set/model/types';
import { rowSetActions, rowSetReducer } from '../../row-set/model/RowSetSlice';
import { offerPdfReducer } from '../../offer-pdf/model/OfferPdfSlice';
import { parseSnapshotV2, restoreV2 } from '../../snapshot/lib/v2/serialize';
import { buildCurrentSnapshotV2 } from '../../snapshot/model/SnapshotThunk';
import type { ComplectVariantRecordDto } from '../model/dto';
import { buildOfRecord } from './record-build.util';
import { isSameBuild } from './same-build.util';

/**
 * Инвариант автооткрытия: состояние → слепок v2 → запись варианта → сборка из
 * записи совпадает с состоянием, которое поднимает слепок сделки (restoreV2).
 * Иначе вход всегда уходил бы на экран выбора.
 */
const garantRow = (key: string, setId: string, extra: Partial<KRow> = {}): KRow => ({
    key,
    setId,
    role: setId === 'general' ? 'main' : 'comparison',
    productType: 'garant',
    refs: { complectCode: 'office', supplyCode: 'internet_1', contractCode: '12' },
    names: { name: 'Гарант-Офис', shortName: 'Офис', alternativeName: null },
    price: {
        base: 100,
        current: 90,
        quantity: 2,
        month: 45,
        sum: 180,
        measure: { id: 1, code: 1, name: 'Месяц', type: 12 },
        discount: { percent: 0.9, amount: 10, current: 'percent' },
    },
    ...extra,
});

const state = (general: RowSet, alternative: RowSet[]): RootState => {
    let rowSet = rowSetReducer(undefined, { type: '@@init' });
    rowSet = rowSetReducer(rowSet, rowSetActions.setContext({ regionCode: '77' }));
    rowSet = rowSetReducer(rowSet, rowSetActions.restore({ general, alternative }));
    return {
        app: { dealId: 1, domain: 'p', bitrix: { user: { ID: '3' }, deal: null }, department: 'sales' },
        portal: { current: null },
        rowSet,
        snapshot: { templateId: null, rqId: null, provider: null, invoiceNumberOwner: null, rememberedInvoiceOwners: [] },
        serviceOffer: { mode: 'current', smartId: null },
        offerPdf: offerPdfReducer(undefined, { type: '@@init' }),
        documentProvider: { current: null },
        catalog: { catalog: emptyCatalog() },
    } as unknown as RootState;
};

const roundtrip = (general: RowSet, alternative: RowSet[]) => {
    const live = state(general, alternative);
    const snapshot = buildCurrentSnapshotV2(live);
    expect(snapshot).not.toBeNull();
    // слепок проходит через JSON, как в колонке rows записи
    const record = { id: 1, variantSmartId: 5, rows: JSON.stringify(snapshot) } as ComplectVariantRecordDto;
    const fromRecord = buildOfRecord(record);
    expect(fromRecord).not.toBeNull();
    return { fromRecord: fromRecord!, live: { regionCode: '77', general, alternative } };
};

describe('кругооборот сборки через запись варианта', () => {
    it('простая сборка совпадает', () => {
        const general: RowSet = {
            id: 'general',
            kind: 'general',
            rows: [garantRow('a', 'general')],
            collapsed: false,
        };
        const { fromRecord, live } = roundtrip(general, []);

        expect(isSameBuild(fromRecord, live)).toBe(true);
    });

    it('состояние, которое поднимает слепок (restoreV2), совпадает с записью', () => {
        const general: RowSet = {
            id: 'general',
            kind: 'general',
            rows: [garantRow('a', 'general')],
            collapsed: false,
        };
        const snapshot = buildCurrentSnapshotV2(state(general, []));
        const raised = restoreV2(parseSnapshotV2(JSON.stringify(snapshot))!);
        const fromRecord = buildOfRecord({
            id: 1,
            variantSmartId: 5,
            rows: JSON.stringify(snapshot),
        } as ComplectVariantRecordDto)!;

        expect(
            isSameBuild(fromRecord, {
                regionCode: raised.regionCode,
                general: raised.general,
                alternative: raised.alternative,
            }),
        ).toBe(true);
    });

    it('totalPrice null и undefined, isFree, разные id наборов и ключи строк не мешают', () => {
        const general: RowSet = {
            id: 'general',
            kind: 'general',
            rows: [garantRow('a', 'general'), garantRow('b', 'general', { isFree: true, role: 'additional' })],
            collapsed: true,
            totalPrice: null,
        };
        const alt: RowSet = {
            id: 'случайный-id',
            kind: 'alternative',
            rows: [garantRow('c', 'случайный-id')],
            collapsed: false,
        };
        const { fromRecord, live } = roundtrip(general, [alt]);
        // живая сторона получила другие id и ключи, чем в записи, и totalPrice не задан вовсе
        const liveOther = {
            ...live,
            general: { ...live.general, id: 'другой', totalPrice: undefined, rows: live.general.rows.map(row => ({ ...row, key: `${row.key}-x` })) },
            alternative: [{ ...alt, id: 'ещё-один' }],
        };

        expect(isSameBuild(fromRecord, live)).toBe(true);
        expect(isSameBuild(fromRecord, liveOther)).toBe(true);
    });

    it('правка цены делает сборки разными', () => {
        const general: RowSet = {
            id: 'general',
            kind: 'general',
            rows: [garantRow('a', 'general')],
            collapsed: false,
        };
        const { fromRecord, live } = roundtrip(general, []);
        const edited = {
            ...live,
            general: {
                ...live.general,
                rows: live.general.rows.map(row => ({ ...row, price: { ...row.price, current: 80 } })),
            },
        };

        expect(isSameBuild(fromRecord, edited)).toBe(false);
    });
});
