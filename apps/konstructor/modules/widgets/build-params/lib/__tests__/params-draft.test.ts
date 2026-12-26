import { describe, expect, it } from 'vitest';
import { rowSetActions, rowSetReducer } from '@/modules/entities/row-set/model/RowSetSlice';
import type { BuildParamsDraft } from '@/modules/entities/row-set/model/types';
import { fullBuildFromParams, ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { initialParamsDraft } from '../params-draft.util';

const FROM_BUILD: BuildParamsDraft = { regionCode: '77', complectType: 'prof', supplyKind: 'internet' };
const TYPED: BuildParamsDraft = { regionCode: null, complectType: 'universal', supplyKind: 'proxima' };

describe('черновик «Параметров»: экспресс-счёт → полный поток и обратно', () => {
    it('не применился — уходит в стор, экран полного потока начинает с него и забирает', () => {
        // экспресс: регион не выбран, «К полной сборке»
        const handoff = fullBuildFromParams(false, TYPED);
        expect(handoff.route).toBe(ROUTE_KONSTRUCTOR.PARAMS);
        let state = rowSetReducer(undefined, rowSetActions.setParamsDraft(handoff.draft));
        expect(state.paramsDraft).toEqual(TYPED);
        // экран /params: черновик из стора важнее текущей сборки
        expect(initialParamsDraft(state.paramsDraft, FROM_BUILD)).toEqual(TYPED);
        // экран забрал черновик
        state = rowSetReducer(state, rowSetActions.setParamsDraft(null));
        expect(state.paramsDraft).toBeNull();
        // следующий экран параметров начинает с текущей сборки
        expect(initialParamsDraft(state.paramsDraft, FROM_BUILD)).toEqual(FROM_BUILD);
    });

    it('применился — передавать нечего, экран начинает с главной строки', () => {
        const handoff = fullBuildFromParams(true, TYPED);
        expect(handoff).toEqual({ route: ROUTE_KONSTRUCTOR.COMPLECT, draft: null });
        expect(initialParamsDraft(null, FROM_BUILD)).toEqual(FROM_BUILD);
    });
});
