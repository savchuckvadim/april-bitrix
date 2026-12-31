import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import { emptyCatalog } from '@/modules/entities/catalog/model/types';
import {
    complectVariantActions,
    complectVariantReducer,
    DEFAULT_COMPLECT_COMPOSITION,
    type ComplectVariantRecordDto,
} from '@/modules/entities/complect-variant';
import { rowSetActions, rowSetReducer, type KRow, type RowSet } from '@/modules/entities/row-set';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { selectEntryAutoOpenVariantId, selectEntryTarget } from '../entry.selectors';

/**
 * Решение на входе по настоящим слайсам: совпадение кандидата со слепком
 * сделки. Стадии из Битрикса вход не ждёт.
 */
const row = (current: number): KRow =>
    ({
        key: 'main',
        setId: 'general',
        role: 'main',
        productType: 'garant',
        refs: { complectCode: 'office', supplyCode: 'internet_1', contractCode: '12' },
        names: { name: 'Офис', shortName: 'Офис', alternativeName: null },
        price: {
            base: 100,
            current,
            quantity: 1,
            month: current,
            sum: current,
            measure: { id: 1, code: 1, name: 'Месяц', type: 12 },
            discount: { percent: 1, amount: 0, current: 'percent' },
        },
    }) as KRow;

const setOf = (current: number): RowSet => ({
    id: 'general',
    kind: 'general',
    rows: [row(current)],
    collapsed: false,
});

const recordOf = (variantSmartId: number, current: number, serviceSmartId: number | null = null): ComplectVariantRecordDto =>
    ({
        id: variantSmartId,
        variantSmartId,
        rows: JSON.stringify({
            schemaVersion: 2,
            dealId: 1,
            domain: 'p',
            userId: null,
            serviceSmartId,
            regionCode: '77',
            contractCode: null,
            supplyCode: null,
            general: setOf(current),
            alternative: [],
            templateId: null,
            savedAt: 'x',
        }),
    }) as ComplectVariantRecordDto;

interface Options {
    records: ComplectVariantRecordDto[];
    hint?: number | null;
    /** Цена в живой сборке */
    live?: number;
    itemsLoaded?: boolean;
    /** Элемент следующего периода отдела сервиса */
    nextPeriodSmartId?: number | null;
}

const makeState = ({ records, hint = null, live = 100, itemsLoaded = false, nextPeriodSmartId = null }: Options): RootState => {
    let variants = complectVariantReducer(undefined, { type: '@@init' });
    variants = complectVariantReducer(variants, complectVariantActions.loading());
    variants = complectVariantReducer(
        variants,
        complectVariantActions.loaded({
            records,
            composition: { ...DEFAULT_COMPLECT_COMPOSITION, openVariantSmartId: hint },
        }),
    );
    if (itemsLoaded) {
        variants = complectVariantReducer(
            variants,
            complectVariantActions.itemsLoaded(
                records.map(record => ({
                    id: Number(record.variantSmartId),
                    title: 'В',
                    stageId: 'DT5_1:REJECTED',
                })),
            ),
        );
    }
    let rowSet = rowSetReducer(undefined, { type: '@@init' });
    rowSet = rowSetReducer(rowSet, rowSetActions.setContext({ regionCode: '77' }));
    rowSet = rowSetReducer(rowSet, rowSetActions.restore({ general: setOf(live), alternative: [] }));
    return {
        app: { dealId: 1 },
        catalog: { catalog: emptyCatalog(), loading: 'succeeded', error: null },
        snapshot: { status: 'restored' },
        portal: { status: 'succeeded', current: { smarts: [{ type: 'complect_variant', entityTypeId: 5 }] } },
        documentProvider: { status: 'ready' },
        serviceOffer: { smartId: nextPeriodSmartId },
        complectVariant: variants,
        rowSet,
    } as unknown as RootState;
};

describe('вход: автооткрытие варианта', () => {
    it('подсказка совпала со слепком сделки — открываем, вход на хаб', () => {
        const state = makeState({
            records: [recordOf(11, 90), recordOf(22, 100)],
            hint: 22,
        });

        expect(selectEntryAutoOpenVariantId(state)).toBe(22);
        expect(selectEntryTarget(state)).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('подсказка не совпала со слепком — выбор варианта', () => {
        const state = makeState({
            records: [recordOf(11, 100), recordOf(22, 90)],
            hint: 22,
        });

        expect(selectEntryAutoOpenVariantId(state)).toBeNull();
        expect(selectEntryTarget(state)).toBe(ROUTE_KONSTRUCTOR.VARIANTS);
    });

    it('несколько вариантов без подсказки — выбор, даже если один из них совпал', () => {
        const state = makeState({ records: [recordOf(11, 100), recordOf(22, 100)] });

        expect(selectEntryTarget(state)).toBe(ROUTE_KONSTRUCTOR.VARIANTS);
    });

    it('единственный вариант совпал — хаб без подсказки', () => {
        const state = makeState({ records: [recordOf(11, 100)] });

        expect(selectEntryAutoOpenVariantId(state)).toBe(11);
        expect(selectEntryTarget(state)).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('единственный вариант не совпал — выбор', () => {
        const state = makeState({ records: [recordOf(11, 100)], live: 120 });

        expect(selectEntryTarget(state)).toBe(ROUTE_KONSTRUCTOR.VARIANTS);
    });

    it('стадии из Битрикса не загружены — вход не ждёт, кандидат считается незакрытым', () => {
        const state = makeState({ records: [recordOf(11, 100)], itemsLoaded: false });

        expect(state.complectVariant.itemsStatus).toBe('loading');
        expect(selectEntryTarget(state)).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('поставщики ещё грузятся — вход ждёт: налог меняет цены после слепка', () => {
        const state = makeState({ records: [recordOf(11, 100)] });
        const waiting = {
            ...state,
            documentProvider: { status: 'loading' },
        } as unknown as RootState;

        expect(selectEntryTarget(waiting)).toBe('wait');
    });

    it('вариант следующего периода на входе не участвует: открывается вариант действующего комплекта', () => {
        const records = [recordOf(11, 100), recordOf(22, 100, 77)];

        const state = makeState({ records, nextPeriodSmartId: 77 });

        expect(selectEntryAutoOpenVariantId(state)).toBe(11);
        expect(selectEntryTarget(state)).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('список периодов отдела сервиса ещё в пути: вход ждёт, чьи варианты, пока неизвестно', () => {
        const state = makeState({ records: [recordOf(11, 100)] });
        const smarts = [...state.portal.current!.smarts!, { type: 'service_offer', entityTypeId: 6 }];
        const service = {
            ...state,
            app: { dealId: 1, department: APP_DEP.SERVICE },
            portal: { ...state.portal, current: { smarts } },
            serviceOffer: { status: 'loading', smartId: null },
        } as unknown as RootState;

        expect(selectEntryTarget(service)).toBe('wait');
        expect(selectEntryTarget({ ...service, serviceOffer: { ...service.serviceOffer, status: 'ready' } })).toBe(
            ROUTE_KONSTRUCTOR.DOCUMENT,
        );
    });

    it('все варианты принадлежат следующему периоду: вход как у сделки без вариантов', () => {
        const hidden = makeState({ records: [recordOf(22, 100, 77)], nextPeriodSmartId: 77 });

        expect(selectEntryAutoOpenVariantId(hidden)).toBeNull();
        expect(selectEntryTarget(hidden)).toBe(selectEntryTarget(makeState({ records: [] })));
    });

    it('битая запись кандидата — выбор варианта', () => {
        const broken = { id: 11, variantSmartId: 11, rows: '{не json' } as ComplectVariantRecordDto;

        expect(selectEntryTarget(makeState({ records: [broken] }))).toBe(ROUTE_KONSTRUCTOR.VARIANTS);
    });
});
