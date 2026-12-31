import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { APP_DEP, appActions, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { updateCompanyChoice } from '../../../client-card/model/ClientCardThunk';
import { COMPLECT_MODE } from '../../../complect-variant/model/dto';
import {
    OPEN_VARIANT_ID,
    OTHER_VARIANT_ID,
    twoVariantRecords,
    unitItems,
} from '../../../contract-document/lib/__fixtures__/contract-units-state';
import { resetEmployeeReads } from '../../../deal';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { rootStateWithVariants } from '../../../offer-document/lib/__fixtures__/variants-state';
import type { PBXField } from '../../../portal';
import type { InitSupplyRequest, InitSupplyResult, SupplyReportGenerateRequest } from '../dto';
import { selectHandoverReportFile } from '../light-handover.selectors';
import { generateSupplyReport } from '../SupplyReportThunk';
import { supplyReportActions, supplyReportReducer } from '../SupplyReportSlice';
import { withPendingVariant } from '../../lib/__fixtures__/pending-variant';
import { formItem } from '../../lib/__fixtures__/supply-deal-fields';
import { REPORT_NEW_VARIANT_BLOCKER } from '../../lib/supply-variants-note';

/**
 * «Сформировать отчёт»: имя «Менеджера ОП» читается до запроса generate-document
 * и уходит в строку «Менеджер» вместо ID; не прочиталось — уходит ID, как раньше.
 */
const mocks = vi.hoisted(() => ({
    updateCompany: vi.fn<(id: unknown, patch: Record<string, unknown>) => Promise<unknown>>(),
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    generate: vi.fn<(request: SupplyReportGenerateRequest) => Promise<{ result: { link: string; file: string } }>>(),
    initSupply:
        vi.fn<
            (
                request: InitSupplyRequest,
            ) => Promise<Pick<InitSupplyResult, 'id_rpa' | 'diskWarning' | 'contactsWarning' | 'timelineWarning'>>
        >(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds }, company: { update: mocks.updateCompany } }) },
}));
vi.mock('../../lib/api/supply-report-helper', () => ({
    SupplyReportHelper: class {
        generate = mocks.generate;
        initSupply = mocks.initSupply;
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

interface StoreOptions {
    /** Настройка портала «Передача в отдел сервиса без заявки» */
    lightHandover?: boolean;
    department?: APP_DEP;
    /** Сделка, поверх которой заполняются портал и компания; по умолчанию один комплект без вариантов */
    base?: RootState;
}

const general = syncedGeneral([garantRowOf('general_main', 'main', 'buh', compositionOf('buh'))]);

/** Компания с «Менеджером ОП» = сотрудник 7; ответственный сделки — сам пользователь. */
const makeStore = ({
    lightHandover = false,
    department = APP_DEP.SALES,
    base = rootStateWith(general),
}: StoreOptions = {}) => {
    const portal = base.portal.current!;
    const company = { ...base.app.bitrix.company, UF_CRM_MANAGER_OP: '7' } as RootState['app']['bitrix']['company'];
    const state: RootState = {
        ...base,
        portal: {
            ...base.portal,
            current: { ...portal, company: { ...portal.company!, bitrixfields: [...portal.company!.bitrixfields, managerField] } },
        },
        app: {
            ...appReducer(
                base.app,
                appActions.setAppData({ domain: base.app.domain, user, deal: DEAL, company, dealId: base.app.dealId }),
            ),
            department,
        },
        appSettings: {
            ...base.appSettings,
            config: { ...base.appSettings.config, lightHandoverEnabled: lightHandover },
        },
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

/** Значение поля компании в отчёте по коду: форма поля бэку свободная. */
const printed = (code: string): unknown =>
    (mocks.generate.mock.calls[0]?.[0]?.bxCompanyItems as Record<string, { current?: unknown } | undefined> | undefined)?.[
        code
    ]?.current;

const printedManager = () => printed('manager_op');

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

    it('выбор в блоке «Клиент» ещё пишется, и Битрикс его не принял: в отчёте прежнее значение', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        mocks.getByIds.mockResolvedValue([]);
        let refuse: (error: Error) => void = () => undefined;
        mocks.updateCompany.mockReturnValue(
            new Promise((_resolve, reject) => {
                refuse = reject;
            }),
        );
        const store = makeStore();
        const before = store.getState().app.bitrix.company?.UF_CRM_OP_CLIENT_TYPE;
        const choosing = store.dispatch(updateCompanyChoice('op_client_type', 'fiz'));
        const generating = store.dispatch(generateSupplyReport());
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(mocks.updateCompany).toHaveBeenCalled();
        expect(mocks.generate).not.toHaveBeenCalled();

        refuse(new Error('Access denied'));
        expect(await choosing).toBe('denied');
        expect(await generating).toBe(true);
        expect(before).toBeTruthy();
        expect(printed('op_client_type')).toBe(before);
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

describe('отчёт о поставке: проданы все варианты', () => {
    it('новый вариант завести не удалось: отчёт без него не собирается, причина на экране', async () => {
        vi.resetAllMocks();
        const sale = rootStateWithVariants(twoVariantRecords(), unitItems, general, { mode: COMPLECT_MODE.multi_contract });
        const store = makeStore({ base: withPendingVariant(sale) });

        expect(await store.dispatch(generateSupplyReport())).toBe(false);
        expect(mocks.generate).not.toHaveBeenCalled();
        expect(store.getState().supplyReport.generate).toMatchObject({
            status: 'error',
            error: REPORT_NEW_VARIANT_BLOCKER,
        });
    });
});

describe('отчёт о поставке: что идёт после отчёта', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        mocks.getByIds.mockResolvedValue([]);
        mocks.generate.mockResolvedValue({ result: { link: 'https://file', file: 'https://api/file' } });
        mocks.initSupply.mockResolvedValue({ id_rpa: 88 });
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    const generated = async (options: StoreOptions, needProcess = true) => {
        const store = makeStore(options);
        store.dispatch(supplyReportActions.setNeedProcess(needProcess));
        expect(await store.dispatch(generateSupplyReport())).toBe(true);
        return store.getState();
    };

    it('обычный режим: заявка RPA с файлом отчёта, окна передачи нет', async () => {
        const state = await generated({});
        expect(mocks.initSupply).toHaveBeenCalledWith(expect.objectContaining({ file: 'https://api/file' }));
        expect(state.supplyReport.generate.rpaId).toBe(88);
        expect(selectHandoverReportFile(state)).toBeNull();
    });

    it('проданы два варианта: в заявку уходят те же наборы, что напечатаны в отчёте', async () => {
        // виды договора уходят с отметкой времени сборки, а запросы собираются один за другим
        vi.setSystemTime(new Date('2026-12-31T12:00:00Z'));
        const base = rootStateWithVariants(twoVariantRecords(), unitItems, general, {
            mode: COMPLECT_MODE.multi_contract,
            openVariantSmartId: OPEN_VARIANT_ID,
        });
        await generated({ base });
        const report = mocks.generate.mock.lastCall?.[0];
        const supply = mocks.initSupply.mock.lastCall?.[0];

        expect(report?.variants?.map(({ variantSmartId }) => variantSmartId)).toEqual([OPEN_VARIANT_ID, OTHER_VARIANT_ID]);
        expect(supply?.variants).toEqual(report?.variants);
        expect(supply?.compositionMode).toBe(COMPLECT_MODE.multi_contract);
    });

    it('заявка создана, но дошло до неё не всё: предупреждения сервера остаются у результата', async () => {
        mocks.initSupply.mockResolvedValue({
            id_rpa: 88,
            diskWarning: 'Диск не принял счёт.docx ',
            contactsWarning: '',
            timelineWarning: 'Состав записан не полностью',
        });
        const state = await generated({});
        expect(state.supplyReport.generate).toMatchObject({
            status: 'done',
            rpaId: 88,
            warnings: ['Диск не принял счёт.docx', 'Состав записан не полностью'],
        });
    });

    it('передача без заявки: RPA не создаётся, отчёт готов для окна передачи', async () => {
        const state = await generated({ lightHandover: true });
        expect(mocks.initSupply).not.toHaveBeenCalled();
        expect(state.supplyReport.generate.rpaId).toBeNull();
        expect(selectHandoverReportFile(state)).toBe('https://api/file');
    });

    it('сервисный отдел: перезаключение идёт заявкой и при включённой настройке', async () => {
        const state = await generated({ lightHandover: true, department: APP_DEP.SERVICE });
        expect(mocks.initSupply).toHaveBeenCalledWith(expect.objectContaining({ flow: 'renewal' }));
        expect(selectHandoverReportFile(state)).toBeNull();
    });

    it('галка процесса снята: только отчёт', async () => {
        const state = await generated({ lightHandover: true }, false);
        expect(mocks.initSupply).not.toHaveBeenCalled();
        expect(selectHandoverReportFile(state)).toBeNull();
    });
});
