import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { resetEmployeeReads } from '../../../deal';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import type { PBXField } from '../../../portal';
import type { SupplyReportGenerateRequest } from '../dto';
import { generateSupplyReport } from '../SupplyReportThunk';
import { supplyReportActions, supplyReportReducer } from '../SupplyReportSlice';
import { formItem } from '../../lib/__fixtures__/supply-deal-fields';

/**
 * «Сформировать отчёт»: имя «Менеджера ОП» читается до запроса generate-document
 * и уходит в строку «Менеджер» вместо ID; не прочиталось — уходит ID, как раньше.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    generate: vi.fn<(request: SupplyReportGenerateRequest) => Promise<{ result: { link: string; file: string } }>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('../../lib/api/supply-report-helper', () => ({
    SupplyReportHelper: class {
        generate = mocks.generate;
    },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: () => () => Promise.resolve(true),
}));

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const manager = { ID: '7', NAME: 'Сергей', LAST_NAME: 'Менеджеров' } as IBXUser;
const managerField = { code: 'manager_op', bitrixId: 'MANAGER_OP', type: 'employee', items: [] } as unknown as PBXField;
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '5' } as unknown as IBXDeal;

/** Компания с «Менеджером ОП» = сотрудник 7; ответственный сделки — сам пользователь. */
const makeStore = () => {
    const base = rootStateWith(syncedGeneral([garantRowOf('general_main', 'main', 'buh', compositionOf('buh'))]));
    const portal = base.portal.current!;
    const company = { ...base.app.bitrix.company, UF_CRM_MANAGER_OP: '7' } as RootState['app']['bitrix']['company'];
    const state: RootState = {
        ...base,
        portal: {
            ...base.portal,
            current: { ...portal, company: { ...portal.company!, bitrixfields: [...portal.company!.bitrixfields, managerField] } },
        },
        app: appReducer(
            base.app,
            appActions.setAppData({ domain: base.app.domain, user, deal: DEAL, company, dealId: base.app.dealId }),
        ),
    };
    return configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            supplyReport: supplyReportReducer(current.supplyReport, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
};

/** Значение поля компании в payload по коду: форма поля бэку свободная. */
const managerOf = (items: unknown): unknown =>
    (items as Record<string, { current?: unknown } | undefined> | undefined)?.['manager_op']?.current;

const printedManager = () => managerOf(mocks.generate.mock.calls[0]?.[0]?.bxCompanyItems);

describe('отчёт о поставке: «Менеджер ОП» именем до запроса', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        mocks.generate.mockResolvedValue({ result: { link: 'https://file', file: 'file' } });
    });

    it('имя читается до generate-document и уходит в строку «Менеджер»', async () => {
        mocks.getByIds.mockResolvedValue([manager]);
        expect(await makeStore().dispatch(generateSupplyReport())).toBe(true);
        expect(mocks.getByIds.mock.invocationCallOrder[0]).toBeLessThan(mocks.generate.mock.invocationCallOrder[0]!);
        expect(printedManager()).toBe('Сергей Менеджеров');
    });

    it('сотрудник не найден — уходит ID, как раньше', async () => {
        mocks.getByIds.mockResolvedValue([]);
        expect(await makeStore().dispatch(generateSupplyReport())).toBe(true);
        expect(printedManager()).toBe('7');
    });

    it('готовый отчёт помнит номер счёта, который в нём напечатан', async () => {
        mocks.getByIds.mockResolvedValue([]);
        const store = makeStore();
        store.dispatch(supplyReportActions.formLoaded([formItem('invoice_number', { value: 'Г3-1' })]));
        await store.dispatch(generateSupplyReport());
        expect(store.getState().supplyReport.generate).toMatchObject({ status: 'done', printedInvoiceNumber: 'Г3-1' });
    });

    it('номер счёта в форме сменился, пока отчёт формировался — результат устарел', async () => {
        mocks.getByIds.mockResolvedValue([]);
        const store = makeStore();
        store.dispatch(supplyReportActions.formLoaded([formItem('invoice_number', { value: 'Г3-1' })]));
        mocks.generate.mockImplementation(async () => {
            store.dispatch(supplyReportActions.setValue({ code: 'invoice_number', value: 'Г3-2' }));
            return { result: { link: 'https://file', file: 'file' } };
        });
        expect(await store.dispatch(generateSupplyReport())).toBe(true);
        expect(store.getState().supplyReport.generate.status).toBe('idle');
    });
});
