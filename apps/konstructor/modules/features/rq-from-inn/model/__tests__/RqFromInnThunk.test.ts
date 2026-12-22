import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rq = vi.hoisted(() => ({
    storeRecord: vi.fn(),
    storeAddress: vi.fn(),
    storeBank: vi.fn(),
    declineCase: vi.fn(),
    fetch: vi.fn(),
}));
const lookup = vi.hoisted(() => ({ byInn: vi.fn(), byBic: vi.fn() }));
const typeWrite = vi.hoisted(() => ({ update: vi.fn() }));

vi.mock('@/modules/entities/bx-rq/lib/api/rq-helper', () => ({ RqHelper: vi.fn(() => rq) }));
vi.mock('@/modules/entities/bx-rq/lib/api/rq-lookup-helper', () => ({ RqLookupHelper: vi.fn(() => lookup) }));
// запись типа клиента в Битрикс: подменяем запись, а шапку патчим как настоящий thunk
vi.mock('@/modules/entities/client-card/model/ClientCardThunk', async () => {
    const { appActions } = await import('@/modules/app/model/AppSlice');
    const { COMPANY_FIELD_KEY, ITEM_BITRIX_ID } = await import(
        '@/modules/features/client-type-prompt/lib/__fixtures__/prompt-store'
    );
    return {
        updateClientChoice:
            (field: string, code: keyof typeof ITEM_BITRIX_ID) =>
            async (dispatch: (action: unknown) => unknown) => {
                const saved = Boolean(typeWrite.update(field, code));
                if (saved) dispatch(appActions.patchCompany({ [COMPANY_FIELD_KEY]: ITEM_BITRIX_ID[code] }));
                return saved;
            },
    };
});

import { appReducer } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { appSettingsActions, appSettingsReducer } from '@/modules/entities/app-settings';
import { DEFAULT_KONSTRUCTOR_APP_CONFIG } from '@/modules/entities/app-settings/model/types';
import type { RqLookupParty } from '@/modules/entities/bx-rq/model/dto';
import { bxrqActions, bxrqReducer } from '@/modules/entities/bx-rq/model/BxRqSlice';
import {
    BX_ADDRESS_TYPE,
    CONTRACT_RQ_GROUP,
    RQ_TYPE,
    type RqItem,
    type RqRecord,
} from '@/modules/entities/bx-rq/model/types';
import { selectClientCard } from '@/modules/entities/client-card/model/selectors';
import { selectCurrentRequisiteInn } from '@/modules/entities/client-inn/model/selectors';
import { portalReducer } from '@/modules/entities/portal/model/PortalSlice';
import {
    COMPANY_FIELD_KEY,
    ITEM_BITRIX_ID,
    loadDeal,
    loadPortal,
    makePortal,
} from '@/modules/features/client-type-prompt/lib/__fixtures__/prompt-store';
import {
    createRqFromInn,
    LOOKUP_EMPTY_TEXT,
    LOOKUP_TIMEOUT_MS,
    LOOKUP_TIMEOUT_TEXT,
    lookupRqFromInn,
    TYPE_SAVE_ERROR,
} from '../RqFromInnThunk';

const ORG_INN = '7707083893';
const PERSON_INN = '500100732259';

const field = (code: string): RqItem => ({
    type: 'string',
    name: code,
    value: '',
    code,
    isRequired: false,
    includes: [RQ_TYPE.ORGANIZATION, RQ_TYPE.IP, RQ_TYPE.FIZ],
    group: CONTRACT_RQ_GROUP.RQ,
    isActive: true,
    isDisable: false,
    order: 1,
});

const template = (type: RQ_TYPE): RqRecord => ({
    bx_id: -1,
    preset_id: 2,
    type,
    fields: ['inn', 'kpp', 'ogrn', 'shortname', 'director', 'last_name', 'first_name'].map(field),
    address: {
        items: [
            {
                anchor_id: 0,
                type_id: BX_ADDRESS_TYPE.REGISTERED,
                name_type: 'Юридический адрес',
                fields: ['address_country', 'address_1'].map(field),
            },
        ],
        current: null,
    },
    bank: { items: [], current: null, fields: [] },
});

const party = (patch: Partial<RqLookupParty> = {}): RqLookupParty =>
    ({
        type: 'LEGAL',
        branchType: 'MAIN',
        inn: ORG_INN,
        kpp: '773601001',
        ogrn: '1027700132195',
        fullName: null,
        shortName: 'ПАО «Ромашка»',
        opf: null,
        address: 'г Москва, ул Вавилова, д 19',
        addressParts: null,
        directorName: 'Иванов Иван Иванович',
        directorPost: null,
        personName: null,
        okpo: null,
        oktmo: null,
        okved: null,
        status: 'ACTIVE',
        registrationDate: null,
        ...patch,
    }) as RqLookupParty;

/** Сделка с компанией типа `companyType` (код пункта), без реквизитов; поиск включён. */
const makeStore = (companyType: keyof typeof ITEM_BITRIX_ID | null = 'commerc'): AppStore => {
    const store = configureStore({
        reducer: { app: appReducer, portal: portalReducer, bxrq: bxrqReducer, appSettings: appSettingsReducer },
    }) as unknown as AppStore;
    loadDeal(store, { company: companyType ? { [COMPANY_FIELD_KEY]: ITEM_BITRIX_ID[companyType] } : {} });
    loadPortal(store, makePortal());
    store.dispatch(appSettingsActions.loaded({ ...DEFAULT_KONSTRUCTOR_APP_CONFIG, requisitesLookupEnabled: true }));
    store.dispatch(
        bxrqActions.setFetched({
            bxrq: {
                [RQ_TYPE.ORGANIZATION]: { items: [], default: template(RQ_TYPE.ORGANIZATION) },
                [RQ_TYPE.IP]: { items: [], default: template(RQ_TYPE.IP) },
                [RQ_TYPE.FIZ]: { items: [], default: template(RQ_TYPE.FIZ) },
                current: null,
            },
        }),
    );
    store.dispatch(bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.ORGANIZATION }));
    return store;
};

const storedValue = (code: string): unknown => {
    const record = rq.storeRecord.mock.calls[0]?.[2] as RqRecord | undefined;
    return record?.fields.find(item => item.code === code)?.value;
};

describe('createRqFromInn: «Создать» в окне «Реквизиты по ИНН»', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        rq.storeRecord.mockResolvedValue(901);
        rq.storeAddress.mockResolvedValue(undefined);
        rq.declineCase.mockImplementation(async (value: string) => `${value} (р. п.)`);
        typeWrite.update.mockReturnValue(true);
    });

    it('тип совпадает: тип не пишется, реквизит сохранён с данными реестра и адресом и стал текущим', async () => {
        const store = makeStore('commerc');
        const result = await store.dispatch(createRqFromInn({ inn: ORG_INN, party: party(), typeCode: 'commerc' }));

        expect(result).toEqual({ kind: 'saved' });
        expect(typeWrite.update).not.toHaveBeenCalled();
        expect(rq.storeRecord).toHaveBeenCalledTimes(1);
        expect(storedValue('inn')).toBe(ORG_INN);
        expect(storedValue('kpp')).toBe('773601001');
        expect(storedValue('shortname')).toBe('ПАО «Ромашка»');
        expect(rq.declineCase).toHaveBeenCalledWith('Иванов Иван Иванович', 'person');
        expect(rq.storeAddress).toHaveBeenCalledTimes(1);
        const [, , rqId, address] = rq.storeAddress.mock.calls[0]!;
        expect(rqId).toBe(901);
        expect(address.fields.find((item: RqItem) => item.code === 'address_1')?.value).toBe('г Москва, ул Вавилова, д 19');

        const state = store.getState();
        expect(state.bxrq.current.item?.bx_id).toBe(901);
        expect(selectCurrentRequisiteInn(state)).toBe(ORG_INN);
        expect(state.bxrq.creating.base).toBeNull();
        expect(state.bxrq.creating.baseInBackground).toBe(false);
    });

    it('тип меняется: сначала записывается тип клиента, потом создаётся реквизит', async () => {
        const store = makeStore('ip');
        const result = await store.dispatch(createRqFromInn({ inn: ORG_INN, party: party(), typeCode: 'commerc' }));

        expect(result).toEqual({ kind: 'saved' });
        expect(typeWrite.update).toHaveBeenCalledWith('clientType', 'commerc');
        expect(typeWrite.update.mock.invocationCallOrder[0]).toBeLessThan(rq.storeRecord.mock.invocationCallOrder[0]!);
        expect(selectClientCard(store.getState()).clientType?.current).toBe('commerc');
    });

    it('тип не записался: остановка с ошибкой, реквизит не создаётся', async () => {
        typeWrite.update.mockReturnValue(false);
        const store = makeStore('ip');
        const result = await store.dispatch(createRqFromInn({ inn: ORG_INN, party: party(), typeCode: 'commerc' }));

        expect(result).toEqual({ kind: 'failed', error: TYPE_SAVE_ERROR });
        expect(rq.storeRecord).not.toHaveBeenCalled();
        expect(store.getState().bxrq.creating.base).toBeNull();
    });

    it('данных нет: открыт обычный новый реквизит с ИНН, ничего не сохранено', async () => {
        const store = makeStore(null);
        const result = await store.dispatch(createRqFromInn({ inn: ORG_INN, party: null, typeCode: 'state' }));

        expect(result).toEqual({ kind: 'draft' });
        expect(typeWrite.update).toHaveBeenCalledWith('clientType', 'state');
        expect(rq.storeRecord).not.toHaveBeenCalled();
        const { base, baseInBackground } = store.getState().bxrq.creating;
        expect(baseInBackground).toBe(false);
        expect(base?.bx_id).toBe(-1);
        expect(base?.type).toBe(RQ_TYPE.ORGANIZATION);
        expect(base?.fields.find(item => item.code === 'inn')?.value).toBe(ORG_INN);
    });

    it('физлицо: сохраняется только ИНН, затем открывается окно правки сохранённого реквизита', async () => {
        const store = makeStore('fiz');
        const ip = party({ type: 'INDIVIDUAL', inn: PERSON_INN, kpp: null, personName: 'Петров Пётр Петрович' });
        const result = await store.dispatch(createRqFromInn({ inn: PERSON_INN, party: ip, typeCode: 'fiz' }));

        expect(result).toEqual({ kind: 'saved' });
        expect(storedValue('inn')).toBe(PERSON_INN);
        expect(storedValue('last_name')).toBe('');
        expect(rq.storeAddress).not.toHaveBeenCalled();
        const { base, baseInBackground } = store.getState().bxrq.creating;
        expect(base?.bx_id).toBe(901);
        expect(baseInBackground).toBe(false);
    });

    it('сохранить не вышло: черновик с данными показан в окне вместе с ошибкой', async () => {
        rq.storeRecord.mockRejectedValue(new Error('Bitrix недоступен'));
        const store = makeStore('commerc');
        const result = await store.dispatch(createRqFromInn({ inn: ORG_INN, party: party(), typeCode: 'commerc' }));

        expect(result).toEqual({ kind: 'draft' });
        const state = store.getState().bxrq;
        expect(state.creating.baseInBackground).toBe(false);
        expect(state.creating.base?.fields.find(item => item.code === 'kpp')?.value).toBe('773601001');
        expect(state.errors?.save).toBe('Bitrix недоступен');
    });
});

describe('lookupRqFromInn: поиск по ИНН компании', () => {
    beforeEach(() => vi.clearAllMocks());
    afterEach(() => vi.useRealTimers());

    it('поиск выключен: запроса нет, окно без данных', async () => {
        const store = makeStore();
        store.dispatch(appSettingsActions.requisitesLookupDisabled());
        await expect(store.dispatch(lookupRqFromInn(ORG_INN))).resolves.toEqual({ parties: [], reason: null });
        expect(lookup.byInn).not.toHaveBeenCalled();
    });

    it('ИНН не сходится: запроса нет, причина в окне', async () => {
        const result = await makeStore().dispatch(lookupRqFromInn('7707083890'));
        expect(lookup.byInn).not.toHaveBeenCalled();
        expect(result.parties).toEqual([]);
        expect(result.reason).toContain('контрольной сумме');
    });

    it('найдено несколько: действующие первыми', async () => {
        const closed = party({ status: 'LIQUIDATED', kpp: '1' });
        const active = party({ kpp: '2' });
        lookup.byInn.mockResolvedValue([closed, active]);
        const result = await makeStore().dispatch(lookupRqFromInn(` ${ORG_INN} `));
        expect(lookup.byInn).toHaveBeenCalledWith('gsr.bitrix24.ru', ORG_INN);
        expect(result.parties.map(item => item.kpp)).toEqual(['2', '1']);
    });

    it('ничего не найдено: причина в окне', async () => {
        lookup.byInn.mockResolvedValue([]);
        await expect(makeStore().dispatch(lookupRqFromInn(ORG_INN))).resolves.toEqual({
            parties: [],
            reason: LOOKUP_EMPTY_TEXT,
        });
    });

    it('сервис не ответил: по сроку окно без данных', async () => {
        vi.useFakeTimers();
        lookup.byInn.mockReturnValue(new Promise(() => undefined));
        const pending = makeStore().dispatch(lookupRqFromInn(ORG_INN));
        await vi.advanceTimersByTimeAsync(LOOKUP_TIMEOUT_MS);
        await expect(pending).resolves.toEqual({ parties: [], reason: LOOKUP_TIMEOUT_TEXT });
    });

    it('сервер сказал «поиск выключен»: кнопки поиска убираются до перезагрузки', async () => {
        lookup.byInn.mockRejectedValue({
            isAxiosError: true,
            response: { status: 403, data: { code: 'REQUISITES_DISABLED', message: 'Поиск реквизитов выключен' } },
        });
        const store = makeStore();
        const result = await store.dispatch(lookupRqFromInn(ORG_INN));
        expect(result.parties).toEqual([]);
        expect(result.reason).toBeTruthy();
        expect(store.getState().appSettings.config.requisitesLookupEnabled).toBe(false);
    });
});
