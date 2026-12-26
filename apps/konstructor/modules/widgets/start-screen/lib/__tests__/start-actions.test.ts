import { describe, expect, it } from 'vitest';
import { canStartExpressInvoice, type ExpressStartInput } from '@/modules/shared/lib/routing/express-flow.util';
import { KONSTRUCTOR_ROUTE_PATH, ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing/routes';
import { START_ACTIONS, startActionRoute, visibleStartActions } from '../start-actions';

const action = (route: ROUTE_KONSTRUCTOR) => START_ACTIONS.find(item => item.route === route)!;

const NEW_DEAL: ExpressStartInput = {
    settings: 'ready',
    invoicesEnabled: true,
    hasDeal: true,
    isCompanyDealAbsent: true,
    isExpressActive: false,
    snapshot: 'none',
    snapshotSaved: false,
    isSaving: false,
    isSaveFailed: false,
    portal: 'succeeded',
    hasVariantSmart: false,
    variants: 'idle',
    variantRecordsCount: 0,
};

const tilesFor = (input: ExpressStartInput) =>
    visibleStartActions(START_ACTIONS, canStartExpressInvoice(input)).map(item => item.title);

const WITHOUT_TILE = ['Избранное', 'Акции', 'Создать'];

describe('start-actions', () => {
    it('«Акции» неактивны: подпись «скоро» и перехода нет', () => {
        const promotions = action(ROUTE_KONSTRUCTOR.PROMOTIONS);
        expect(promotions.title).toBe('Акции');
        expect(promotions.soon).toBe(true);
        expect(startActionRoute(promotions)).toBeNull();
    });

    it('«Избранное» и «Создать» ведут на свои экраны', () => {
        expect(startActionRoute(action(ROUTE_KONSTRUCTOR.FAVORITES))).toBe(ROUTE_KONSTRUCTOR.FAVORITES);
        expect(startActionRoute(action(ROUTE_KONSTRUCTOR.PARAMS))).toBe(ROUTE_KONSTRUCTOR.PARAMS);
        expect(START_ACTIONS.filter(item => item.soon).map(item => item.route)).toEqual([
            ROUTE_KONSTRUCTOR.PROMOTIONS,
        ]);
    });

    it('сам экран акций остаётся в таблице адресов', () => {
        expect(KONSTRUCTOR_ROUTE_PATH[ROUTE_KONSTRUCTOR.PROMOTIONS]).toBe('/promotions');
    });

    it('«Счёт» ведёт на первый шаг экспресс-счёта и только у неё признак экспресса', () => {
        const invoice = action(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        expect(invoice.title).toBe('Счёт');
        expect(startActionRoute(invoice)).toBe(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        expect(KONSTRUCTOR_ROUTE_PATH[ROUTE_KONSTRUCTOR.EXPRESS_PARAMS]).toBe('/express/params');
        expect(START_ACTIONS.filter(item => item.express).map(item => item.title)).toEqual(['Счёт']);
    });

    it('плитка «Счёт» — четвёртой в сделке без сохранённой сборки', () => {
        expect(tilesFor(NEW_DEAL)).toEqual([...WITHOUT_TILE, 'Счёт']);
    });

    it('из компании без сделки плитка «Счёт» есть: слепок и варианты не читаются (idle)', () => {
        expect(tilesFor({ ...NEW_DEAL, hasDeal: false, snapshot: 'idle', hasVariantSmart: true, variants: 'idle' })).toEqual([
            ...WITHOUT_TILE,
            'Счёт',
        ]);
    });

    it('без сохранённой сборки решает не строка в памяти: экспресс идёт — плитка остаётся', () => {
        expect(tilesFor({ ...NEW_DEAL, isExpressActive: true })).toEqual([...WITHOUT_TILE, 'Счёт']);
    });

    it('сборка у сделки есть, чтение упало, сделки или счетов нет — плитки нет', () => {
        expect(tilesFor({ ...NEW_DEAL, snapshot: 'restored' })).toEqual(WITHOUT_TILE);
        expect(tilesFor({ ...NEW_DEAL, snapshotSaved: true })).toEqual(WITHOUT_TILE);
        expect(tilesFor({ ...NEW_DEAL, hasVariantSmart: true, variants: 'ready', variantRecordsCount: 1 })).toEqual(
            WITHOUT_TILE,
        );
        expect(tilesFor({ ...NEW_DEAL, snapshot: 'error' })).toEqual(WITHOUT_TILE);
        expect(tilesFor({ ...NEW_DEAL, hasVariantSmart: true, variants: 'error' })).toEqual(WITHOUT_TILE);
        expect(tilesFor({ ...NEW_DEAL, isSaving: true })).toEqual(WITHOUT_TILE);
        expect(tilesFor({ ...NEW_DEAL, isSaveFailed: true })).toEqual(WITHOUT_TILE);
        expect(tilesFor({ ...NEW_DEAL, portal: 'loading' })).toEqual(WITHOUT_TILE);
        expect(tilesFor({ ...NEW_DEAL, hasDeal: false, isCompanyDealAbsent: false })).toEqual(WITHOUT_TILE);
        expect(tilesFor({ ...NEW_DEAL, invoicesEnabled: false })).toEqual(WITHOUT_TILE);
    });
});
