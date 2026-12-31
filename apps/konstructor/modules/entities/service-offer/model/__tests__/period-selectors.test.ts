import { describe, expect, it } from 'vitest';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { SERVICE_OFFER_SMART_TYPE } from '../types';
import {
    selectHasNextPeriodBuild,
    selectHasServicePeriods,
    selectIsCurrentPeriod,
    selectIsNextPeriodUnsaved,
    selectIsRunningComplect,
} from '../period.selectors';
import { selectPeriodStore } from '../period-fields.selectors';

const PORTAL = { smarts: [{ type: SERVICE_OFFER_SMART_TYPE, group: 'sales', entityTypeId: 1042 }] };

interface StateInput {
    department: APP_DEP;
    dealId: number | null;
    portal: unknown;
    mode: string;
    saved: boolean;
    /** У следующего периода есть своя запись */
    nextSaved: boolean;
    /** Сборка следующего периода, начатая в этой сессии */
    parkedNext: boolean;
    status: string;
    smartId: number | null;
}

const stateOf = (over: Partial<StateInput> = {}) => {
    const { department = APP_DEP.SERVICE, dealId = 226943, portal = PORTAL, mode = 'deal', saved = true } = over;
    const { status = 'ready', smartId = null, nextSaved = false, parkedNext = false } = over;
    return {
        app: { department, dealId },
        portal: { current: portal },
        serviceOffer: {
            mode,
            status,
            smartId,
            hasDealSnapshot: saved,
            hasSmartSnapshot: nextSaved,
            parked: parkedNext ? { smart: { rows: '{}' } } : {},
        },
    } as unknown as RootState;
};

describe('периоды сделки отдела сервиса', () => {
    it('периоды есть только у отдела сервиса со сделкой и смартом на портале', () => {
        expect(selectHasServicePeriods(stateOf())).toBe(true);
        expect(selectHasServicePeriods(stateOf({ department: APP_DEP.SALES }))).toBe(false);
        expect(selectHasServicePeriods(stateOf({ dealId: null }))).toBe(false);
        expect(selectHasServicePeriods(stateOf({ portal: { smarts: [] } }))).toBe(false);
        expect(selectHasServicePeriods(stateOf({ portal: null }))).toBe(false);
    });

    it('действующий комплект: текущий период и уже записанная сборка', () => {
        expect(selectIsCurrentPeriod(stateOf())).toBe(true);
        expect(selectIsRunningComplect(stateOf())).toBe(true);
        expect(selectIsRunningComplect(stateOf({ saved: false }))).toBe(false);
        expect(selectIsCurrentPeriod(stateOf({ mode: 'smart' }))).toBe(false);
        expect(selectIsRunningComplect(stateOf({ mode: 'smart' }))).toBe(false);
    });

    it('записан только следующий период: на экране его сборка, сохранение в сделку спрашивает', () => {
        expect(selectIsRunningComplect(stateOf({ saved: false, nextSaved: true }))).toBe(true);
    });

    it('своя сборка следующего периода: записанная или начатая в этой сессии', () => {
        expect(selectHasNextPeriodBuild(stateOf())).toBe(false);
        expect(selectHasNextPeriodBuild(stateOf({ nextSaved: true }))).toBe(true);
        expect(selectHasNextPeriodBuild(stateOf({ parkedNext: true }))).toBe(true);
        expect(selectHasNextPeriodBuild(stateOf({ status: 'error' }))).toBe(true);
    });

    it.each(['idle', 'loading', 'error'])('список записей сделки %s: комплект считается действующим', status => {
        expect(selectIsRunningComplect(stateOf({ saved: false, status }))).toBe(true);
    });

    it('где остаётся введённое в документе', () => {
        expect(selectPeriodStore(stateOf())).toBe('deal');
        expect(selectPeriodStore(stateOf({ dealId: null }))).toBe('no-deal');
        expect(selectPeriodStore(stateOf({ mode: 'smart', smartId: 77 }))).toBe('next-period');
        expect(selectPeriodStore(stateOf({ mode: 'smart' }))).toBe('next-period-unsaved');
        expect(selectIsNextPeriodUnsaved(stateOf({ mode: 'smart' }))).toBe(true);
        expect(selectIsNextPeriodUnsaved(stateOf({ mode: 'smart', smartId: 77 }))).toBe(false);
    });
});
