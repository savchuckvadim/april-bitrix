import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { resetEmployeeReads } from '../../../deal';
import type { PBXField } from '../../../portal';
import { resolveSupplyManagerName } from '../SupplyManagerThunk';

/**
 * Строка «Менеджер» отчёта о поставке: поле компании «Менеджер ОП» хранит ID
 * сотрудника, в печать идёт его имя. Текущий пользователь и прочитанный
 * ответственный сделки берутся из стора; другого сотрудника читаем при
 * формировании с повторами; не прочитался — null, отчёт печатает ID, как раньше.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const assignee = { ID: '12', NAME: 'Анна', LAST_NAME: 'Ответственная' } as IBXUser;
const manager = { ID: '7', NAME: 'Сергей', LAST_NAME: 'Менеджеров' } as IBXUser;
const managerField = { code: 'manager_op', bitrixId: 'MANAGER_OP', type: 'employee', items: [] } as unknown as PBXField;
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;
const NO_RETRY_PAUSE = { delayMs: 0 };

/** Компания с «Менеджером ОП» = managerId (пусто — поле не заполнено), сделка с ответственным 12. */
const makeStore = (managerId: string, assigneeRead = false) => {
    const base = rootStateWith(syncedGeneral([garantRowOf('general_main', 'main', 'buh', compositionOf('buh'))]));
    const portal = base.portal.current!;
    const company = { ...base.app.bitrix.company, UF_CRM_MANAGER_OP: managerId } as RootState['app']['bitrix']['company'];
    const started = appReducer(
        base.app,
        appActions.setAppData({ domain: base.app.domain, user, deal: DEAL, company, dealId: base.app.dealId }),
    );
    const state: RootState = {
        ...base,
        portal: {
            ...base.portal,
            current: { ...portal, company: { ...portal.company!, bitrixfields: [...portal.company!.bitrixfields, managerField] } },
        },
        app: assigneeRead ? appReducer(started, appActions.assigneeLoaded(assignee)) : started,
    };
    return configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
};

describe('отчёт о поставке: имя «Менеджера ОП»', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    it('другой сотрудник читается при формировании', async () => {
        mocks.getByIds.mockResolvedValue([manager]);
        const name = await makeStore('7').dispatch(resolveSupplyManagerName(NO_RETRY_PAUSE));
        expect(name).toBe('Сергей Менеджеров');
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
        expect(mocks.getByIds.mock.calls[0]?.[0]).toEqual([7]);
    });

    it('сбой чтения — повторы; так и не прочитался — null, в печати остаётся ID', async () => {
        mocks.getByIds.mockRejectedValue(new Error('network'));
        const name = await makeStore('7').dispatch(resolveSupplyManagerName(NO_RETRY_PAUSE));
        expect(name).toBeNull();
        expect(mocks.getByIds).toHaveBeenCalledTimes(3);
    });

    it('это текущий пользователь — имя из стора, без запроса', async () => {
        expect(await makeStore('5').dispatch(resolveSupplyManagerName(NO_RETRY_PAUSE))).toBe('Пётр Открывший');
        expect(mocks.getByIds).not.toHaveBeenCalled();
    });

    it('это прочитанный ответственный сделки — имя из стора, без запроса', async () => {
        expect(await makeStore('12', true).dispatch(resolveSupplyManagerName(NO_RETRY_PAUSE))).toBe('Анна Ответственная');
        expect(mocks.getByIds).not.toHaveBeenCalled();
    });

    it('поле не заполнено — читать некого', async () => {
        expect(await makeStore('').dispatch(resolveSupplyManagerName(NO_RETRY_PAUSE))).toBeNull();
        expect(mocks.getByIds).not.toHaveBeenCalled();
    });
});
