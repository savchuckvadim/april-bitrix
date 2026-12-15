import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import reportReducer, {
    reportActions,
} from '@/modules/entities/report/model/report-slice';
import departmentReducer, {
    departmentActions,
} from '@/modules/entities/department/model/department-slice';
import { makeCurrentUser } from '@/modules/entities/department/__tests__/department-fixtures';
import {
    EReportDateMode,
    type ReportPeriod,
} from '@/modules/entities/report/model/types/report/report-type';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import {
    reportTypeActions,
    reportTypeReducer,
} from '@/modules/feature/report-widget-type/model/ReportTypeSlice';
import { reportFilterDraftReducer } from '../filter-draft/report-filter-draft.slice';

/*
 * Заготовка тестов периодов в шапке и их связи с фильтром: стор с
 * приложением, структурой отделов, периодом фильтра, вкладкой и
 * черновиком панели. «Сегодня» в тестах — вторник 15.12.2026 (TODAY).
 */

export interface TestStore {
    dispatch: AppDispatch;
    getState: () => RootState;
}

/** Вторник, 15 декабря 2026, полдень. */
export const TODAY = new Date(2026, 11, 15, 12, 0, 0);

/** Текущие периоды при «сегодня» 15.12.2026. */
export const CURRENT = {
    day: { from: '2026-12-15', to: '2026-12-15' },
    week: { from: '2026-12-14', to: '2026-12-20' },
    month: { from: '2026-12-01', to: '2026-12-31' },
} as const;

const user = (id: number): BXUser =>
    ({ ID: id, NAME: `Имя${id}` }) as unknown as BXUser;

export const USERS = [user(1), user(2), user(3)];
const REAL_USER = { ID: 99, LAST_NAME: 'Руководитель' } as unknown as BXUser;

/** Диапазон 1–20 ноября — период фильтра по умолчанию в тестах. */
export const NOVEMBER_RANGE: ReportPeriod = {
    mode: EReportDateMode.RANGE,
    from: '2026-11-01',
    to: '2026-11-20',
};

interface StoreOptions {
    tab?: EReportType;
    /** Период фильтра на старте (по умолчанию — NOVEMBER_RANGE). */
    period?: ReportPeriod;
}

export const makeQuickPeriodStore = (options: StoreOptions = {}): TestStore => {
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            report: reportReducer,
            department: departmentReducer,
            reportType: reportTypeReducer,
            reportFilterDraft: reportFilterDraftReducer,
        }),
    });
    store.dispatch(
        appActions.setAppData({ domain: 'test.bitrix24.ru', user: REAL_USER }),
    );
    store.dispatch(
        reportTypeActions.setCurrentReportType(options.tab ?? EReportType.All),
    );
    store.dispatch(
        departmentActions.setStructure({
            isMulti: false,
            multipleTag: null,
            departments: [],
            currentUser: makeCurrentUser(),
            visibleUsers: USERS,
            visibleGroups: [],
            isHeadManager: true,
            defaultSelected: [USERS[0]!],
        }),
    );
    store.dispatch(reportActions.setPeriod(options.period ?? NOVEMBER_RANGE));
    return store as unknown as TestStore;
};

/** Показанный период: режим и даты (без служебных полей). */
export const shownOf = (store: TestStore) => {
    const { mode, from, to } = store.getState().report.date;
    return { mode, from, to };
};

/** Период фильтра: режим и даты. */
export const filterOf = (store: TestStore) => {
    const { mode, from, to } = store.getState().report.filterPeriod;
    return { mode, from, to };
};
