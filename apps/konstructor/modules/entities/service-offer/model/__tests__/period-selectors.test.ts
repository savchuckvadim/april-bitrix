import { describe, expect, it } from 'vitest';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { SERVICE_OFFER_SMART_TYPE } from '../types';
import { selectHasServicePeriods, selectIsCurrentPeriod, selectIsRunningComplect } from '../period.selectors';

const PORTAL = { smarts: [{ type: SERVICE_OFFER_SMART_TYPE, group: 'sales', entityTypeId: 1042 }] };

const stateOf = (over: Partial<{ department: APP_DEP; dealId: number | null; portal: unknown; mode: string; saved: boolean }> = {}) => {
    const { department = APP_DEP.SERVICE, dealId = 226943, portal = PORTAL, mode = 'deal', saved = true } = over;
    return {
        app: { department, dealId },
        portal: { current: portal },
        serviceOffer: { mode, hasDealSnapshot: saved },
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
});
