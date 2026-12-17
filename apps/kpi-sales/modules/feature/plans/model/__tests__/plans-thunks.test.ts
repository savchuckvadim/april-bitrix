import { beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { BXUser } from '@workspace/bx';
import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import departmentReducer, {
    departmentActions,
} from '@/modules/entities/department/model/department-slice';
import type { CurrentUserInfo } from '@/modules/entities/department/model';
import { PLANS_BY_DAY_ERRORS } from '../../lib/plans-by-day.texts';
import { PLANS_SETTINGS_TEXT } from '../../lib/plans-settings.texts';
import { plansActions, plansReducer } from '../plans-slice';
import { savePlans } from '../plans-thunks';
import type { PlansConfig, PlanTargetSaveItem } from '../index';

/*
 * Сохранение раздела «Планы» старыми ручками: от имени реального
 * пользователя сессии (requesterUserId строкой, не «Смотреть как…», не
 * 0 и не null); при планах по дням targets/save не зовётся; отказ сервера
 * по праву — его текстом. Старое окно перед отправкой перечитывает режим:
 * планы по дням включили, пока вкладка была открыта, — ничего не шлём.
 */

const FRESH_CONFIG: PlansConfig = {
    version: 1,
    indicators: [
        {
            code: 'calls_done',
            enabled: true,
            customName: 'Звонки',
            periodType: 'month',
        },
    ],
};

const { calls, failWith, server } = vi.hoisted(() => ({
    calls: [] as { route: string; requesterUserId: string }[],
    failWith: { error: null as unknown, configGet: null as unknown },
    server: { byDay: false },
}));

vi.mock('../../lib/api/plans-helper', () => ({
    PlansHelper: class {
        getConfig() {
            calls.push({ route: 'config/get', requesterUserId: '' });
            if (failWith.configGet) return Promise.reject(failWith.configGet);
            return Promise.resolve({
                catalog: [],
                config: FRESH_CONFIG,
                byDay: server.byDay,
            });
        }
        saveConfig(_domain: string, requesterUserId: string, config: unknown) {
            calls.push({ route: 'config/save', requesterUserId });
            if (failWith.error) return Promise.reject(failWith.error);
            return Promise.resolve(config);
        }
        saveTargets(_domain: string, requesterUserId: string) {
            calls.push({ route: 'targets/save', requesterUserId });
            return Promise.resolve();
        }
        getTargets() {
            calls.push({ route: 'targets/get', requesterUserId: '' });
            return Promise.resolve({});
        }
    },
}));

interface TestStore {
    dispatch: AppDispatch;
    getState: () => RootState;
}

const CONFIG: PlansConfig = { version: 1, indicators: [] };
const TARGETS: PlanTargetSaveItem[] = [
    { userId: 25, code: 'calls_done', value: 10 },
];
const STORED_TARGETS = { 25: { calls_done: 5 } };

const ROP: CurrentUserInfo = {
    userId: 7,
    isHead: true,
    headOf: 'op',
    headOfDepartmentIds: [10],
    visibility: 'department',
    headOfSource: 'structure',
    isSuperUser: false,
    subordinateIds: [25],
} as CurrentUserInfo;

const makeStore = (byDay: boolean, userId: number | null): TestStore => {
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            plans: plansReducer,
            department: departmentReducer,
        }),
    });
    store.dispatch(
        appActions.setAppData({
            domain: 'april-garant.bitrix24.ru',
            // Без пользователя — фрейм без ID (не инициализирован)
            user: (userId === null ? {} : { ID: userId }) as unknown as BXUser,
        }),
    );
    store.dispatch(
        departmentActions.setStructure({
            isMulti: false,
            multipleTag: null,
            departments: [],
            currentUser: ROP,
            visibleUsers: [],
            visibleGroups: [],
            isHeadManager: true,
            defaultSelected: [],
        }),
    );
    store.dispatch(
        plansActions.ready({
            catalog: [],
            config: CONFIG,
            targetsByUser: byDay ? {} : STORED_TARGETS,
            byDay,
        }),
    );
    return store as unknown as TestStore;
};

const routes = (): string[] => calls.map(call => call.route);

beforeEach(() => {
    calls.length = 0;
    failWith.error = null;
    failWith.configGet = null;
    server.byDay = false;
});

describe('savePlans — старые ручки сохранения', () => {
    it('планы по дням выключены: режим перечитан, конфиг и цели от имени реального пользователя строкой', async () => {
        const store = makeStore(false, 7);
        await expect(store.dispatch(savePlans(CONFIG, TARGETS))).resolves.toBe(
            true,
        );
        expect(calls).toEqual([
            { route: 'config/get', requesterUserId: '' },
            { route: 'config/save', requesterUserId: '7' },
            { route: 'targets/save', requesterUserId: '7' },
            { route: 'targets/get', requesterUserId: '' },
        ]);
        expect(store.getState().plans.saveStatus).toBe('saved');
        expect(store.getState().plans.byDay).toBe(false);
    });

    it('«Смотреть как…» не подменяет автора: шлём реального пользователя', async () => {
        const store = makeStore(false, 7);
        store.dispatch(
            appActions.setViewAsUser({ ID: 25 } as unknown as BXUser),
        );
        // Право в «Смотреть как…» — по роли просматриваемого (тот же ROP)
        await store.dispatch(savePlans(CONFIG, TARGETS));
        expect(calls.find(call => call.route === 'config/save')).toEqual({
            route: 'config/save',
            requesterUserId: '7',
        });
    });

    it('планы по дням включены: только конфиг, режим не перечитывается, targets/save не зовётся', async () => {
        const store = makeStore(true, 7);
        await expect(store.dispatch(savePlans(CONFIG, TARGETS))).resolves.toBe(
            true,
        );
        expect(routes()).toEqual(['config/save']);
    });

    it('нет пользователя сессии — запрос не уходит, просим переоткрыть приложение', async () => {
        const store = makeStore(false, null);
        await expect(store.dispatch(savePlans(CONFIG, TARGETS))).resolves.toBe(
            false,
        );
        expect(calls).toEqual([]);
        expect(store.getState().plans.saveError).toBe(
            PLANS_BY_DAY_ERRORS.session,
        );
    });

    it('403 по праву — текст сервера как есть', async () => {
        const message =
            'Менять планы может руководитель отдела продаж или руководитель над отделами продаж (ЦУП) и суперпользователь April.';
        failWith.error = {
            message: 'Request failed with status code 403',
            response: { status: 403, data: { message } },
        };
        const store = makeStore(false, 7);
        await expect(store.dispatch(savePlans(CONFIG, TARGETS))).resolves.toBe(
            false,
        );
        expect(store.getState().plans.saveStatus).toBe('error');
        expect(store.getState().plans.saveError).toBe(message);
    });
});

describe('savePlans — вкладка открыта до включения планов по дням', () => {
    it('на сервере уже планы по дням: ничего не сохраняем, стор переключён, объясняем словами', async () => {
        server.byDay = true;
        const store = makeStore(false, 7);
        await expect(store.dispatch(savePlans(CONFIG, TARGETS))).resolves.toBe(
            false,
        );
        expect(routes()).toEqual(['config/get']);
        const plans = store.getState().plans;
        expect(plans.byDay).toBe(true);
        // Как после свежей загрузки: конфиг с сервера, целей из полей нет
        expect(plans.indicators).toEqual(FRESH_CONFIG.indicators);
        expect(plans.targetsByUser).toEqual({});
        expect(plans.status).toBe('ready');
        expect(plans.saveStatus).toBe('error');
        expect(plans.saveError).toBe(PLANS_SETTINGS_TEXT.byDayEnabledMeanwhile);
    });

    it('режим перечитать не удалось (сеть): ничего не сохраняем, просим повторить', async () => {
        failWith.configGet = new Error('Network Error');
        const store = makeStore(false, 7);
        await expect(store.dispatch(savePlans(CONFIG, TARGETS))).resolves.toBe(
            false,
        );
        expect(routes()).toEqual(['config/get']);
        const plans = store.getState().plans;
        expect(plans.byDay).toBe(false);
        expect(plans.targetsByUser).toEqual(STORED_TARGETS);
        expect(plans.saveStatus).toBe('error');
        expect(plans.saveError).toBe(PLANS_SETTINGS_TEXT.modeCheckFailed);
    });

    it('после повтора с прежним режимом сохраняется как раньше', async () => {
        failWith.configGet = new Error('Network Error');
        const store = makeStore(false, 7);
        await store.dispatch(savePlans(CONFIG, TARGETS));
        failWith.configGet = null;
        calls.length = 0;
        await expect(store.dispatch(savePlans(CONFIG, TARGETS))).resolves.toBe(
            true,
        );
        expect(routes()).toEqual([
            'config/get',
            'config/save',
            'targets/save',
            'targets/get',
        ]);
        expect(store.getState().plans.saveStatus).toBe('saved');
    });
});
