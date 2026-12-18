import { describe, expect, it } from 'vitest';
import { departmentActions } from '@/modules/entities/department/model/department-slice';
import { makeCurrentUser } from '@/modules/entities/department/__tests__/department-fixtures';
import reportReducer, {
    reportActions,
    type ReportState,
} from '../model/report-slice';

/*
 * Отметка «сохранённый фильтр применён» (savedFilterApplied): отличает «ещё
 * грузится» от «применён, фильтра нет» (savedFilter в обоих случаях null).
 * Ставится применением фильтра, снимается новой структурой отделов — её
 * выбор по умолчанию ещё не окончательный.
 */

const STRUCTURE = departmentActions.setStructure({
    isMulti: false,
    multipleTag: null,
    departments: [],
    currentUser: makeCurrentUser(),
    visibleUsers: [],
    visibleGroups: [],
    isHeadManager: true,
    defaultSelected: [],
});

const initial = (): ReportState => reportReducer(undefined, { type: '@@init' });

describe('report.savedFilterApplied', () => {
    it('сначала не применён', () => {
        const state = initial();
        expect(state.savedFilterApplied).toBe(false);
        expect(state.savedFilter).toBeNull();
    });

    it('применён и без сохранённого фильтра (null)', () => {
        const state = reportReducer(initial(), reportActions.setSavedFilter(null));
        expect(state.savedFilterApplied).toBe(true);
        expect(state.savedFilter).toBeNull();
    });

    it('применён с действиями фильтра', () => {
        const state = reportReducer(
            initial(),
            reportActions.setSavedFilter(['call_done']),
        );
        expect(state.savedFilterApplied).toBe(true);
        expect(state.savedFilter).toEqual(['call_done']);
    });

    it('новая структура отделов снимает отметку, действия фильтра остаются', () => {
        let state = reportReducer(
            initial(),
            reportActions.setSavedFilter(['call_done']),
        );
        state = reportReducer(state, STRUCTURE);
        expect(state.savedFilterApplied).toBe(false);
        expect(state.savedFilter).toEqual(['call_done']);
    });

    it('прочие действия отметку не трогают', () => {
        let state = reportReducer(initial(), reportActions.setSavedFilter(null));
        state = reportReducer(state, reportActions.setChainDeferred(true));
        state = reportReducer(state, reportActions.clearReportData());
        expect(state.savedFilterApplied).toBe(true);
    });
});
