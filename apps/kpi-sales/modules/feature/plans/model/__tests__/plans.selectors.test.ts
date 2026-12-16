import { describe, expect, it } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXDepartment, BXUser } from '@workspace/bx';
import type { RootState } from '@/modules/app/model/store';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import departmentReducer, {
    departmentActions,
} from '@/modules/entities/department/model/department-slice';
import type {
    CurrentUserInfo,
    SalesDepartment,
} from '@/modules/entities/department/model';
import {
    selectCanSetCommonPlanNorm,
    selectPlansRequesterUserId,
} from '../plans.selectors';

/*
 * Кто спрашивает ручки планов (реальный пользователь сессии строкой) и
 * можно ли предлагать норму «для всех» — по структуре отделов продаж.
 */

const salesDepartment = (id: number): SalesDepartment => ({
    department: { ID: id } as unknown as BXDepartment,
    groups: [],
    allUsers: [],
});

const currentUser = (patch: Partial<CurrentUserInfo>): CurrentUserInfo =>
    ({
        userId: 7,
        isHead: true,
        headOf: 'op',
        headOfDepartmentIds: [10],
        visibility: 'department',
        headOfSource: 'structure',
        isSuperUser: false,
        subordinateIds: [],
        ...patch,
    }) as CurrentUserInfo;

const stateOf = (options: {
    userId: number | string | null;
    user?: Partial<CurrentUserInfo>;
    departments?: number[];
    realSuperUser?: boolean;
    viewAs?: boolean;
}): RootState => {
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            department: departmentReducer,
        }),
    });
    store.dispatch(
        appActions.setAppData({
            domain: 'april-garant.bitrix24.ru',
            user: (options.userId === null
                ? {}
                : { ID: options.userId }) as unknown as BXUser,
        }),
    );
    if (options.realSuperUser) store.dispatch(appActions.setRealSuperUser(true));
    if (options.viewAs) {
        store.dispatch(
            appActions.setViewAsUser({ ID: 25 } as unknown as BXUser),
        );
    }
    store.dispatch(
        departmentActions.setStructure({
            isMulti: false,
            multipleTag: null,
            departments: (options.departments ?? [10, 20]).map(salesDepartment),
            currentUser: currentUser(options.user ?? {}),
            visibleUsers: [],
            visibleGroups: [],
            isHeadManager: true,
            defaultSelected: [],
        }),
    );
    return store.getState() as unknown as RootState;
};

describe('selectPlansRequesterUserId', () => {
    it('id реального пользователя строкой — и в «Смотреть как…»', () => {
        expect(selectPlansRequesterUserId(stateOf({ userId: 7 }))).toBe('7');
        expect(selectPlansRequesterUserId(stateOf({ userId: '447' }))).toBe(
            '447',
        );
        expect(
            selectPlansRequesterUserId(stateOf({ userId: 7, viewAs: true })),
        ).toBe('7');
    });

    it('нет пользователя, 0 или не число — null: запрос не шлём', () => {
        expect(selectPlansRequesterUserId(stateOf({ userId: null }))).toBeNull();
        expect(selectPlansRequesterUserId(stateOf({ userId: 0 }))).toBeNull();
        expect(selectPlansRequesterUserId(stateOf({ userId: 'x' }))).toBeNull();
    });
});

describe('selectCanSetCommonPlanNorm', () => {
    it('руководитель части отделов продаж — нет', () => {
        expect(selectCanSetCommonPlanNorm(stateOf({ userId: 7 }))).toBe(false);
    });

    it('руководитель всех отделов продаж — да', () => {
        expect(
            selectCanSetCommonPlanNorm(
                stateOf({
                    userId: 7,
                    user: { headOfDepartmentIds: [10, 20] },
                }),
            ),
        ).toBe(true);
    });

    it('ЦУП и видимость «вся структура» — да', () => {
        expect(
            selectCanSetCommonPlanNorm(
                stateOf({ userId: 7, user: { headOf: 'cup' } }),
            ),
        ).toBe(true);
        expect(
            selectCanSetCommonPlanNorm(
                stateOf({ userId: 7, user: { visibility: 'all' } }),
            ),
        ).toBe(true);
    });

    it('суперпользователь April — да, но не в «Смотреть как…»', () => {
        const superUser = { userId: 7, realSuperUser: true };
        expect(selectCanSetCommonPlanNorm(stateOf(superUser))).toBe(true);
        expect(
            selectCanSetCommonPlanNorm(stateOf({ ...superUser, viewAs: true })),
        ).toBe(false);
    });
});
