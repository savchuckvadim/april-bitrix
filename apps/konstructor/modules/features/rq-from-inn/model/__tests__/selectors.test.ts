import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { appReducer } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { bxrqReducer } from '@/modules/entities/bx-rq/model/BxRqSlice';
import { RQ_TYPE } from '@/modules/entities/bx-rq/model/types';
import type { Portal } from '@/modules/entities/portal';
import { portalReducer } from '@/modules/entities/portal/model/PortalSlice';
import {
    loadDeal,
    loadPortal,
    loadRequisites,
} from '@/modules/features/client-type-prompt/lib/__fixtures__/prompt-store';
import {
    selectRqFromInnCurrentType,
    selectRqFromInnOffer,
    selectRqFromInnTypeOptions,
} from '../selectors';

/** Пункты поля «Тип клиента» со стандартными кодами и подписями портала. */
const ITEMS = [
    { code: 'commerc', name: 'Коммерческие', bitrixId: 31 },
    { code: 'ip', name: 'ИП', bitrixId: 32 },
    { code: 'state', name: 'Бюджетники', bitrixId: 33 },
    { code: 'fiz', name: 'Физ. лицо', bitrixId: 34 },
    { code: 'layer', name: 'Адвокаты', bitrixId: 35 },
];

const COMPANY_TYPE_KEY = 'UF_CRM_OP_CLIENT_TYPE';
const DEAL_TYPE_KEY = 'UF_CRM_OP_CLIENT_TYPE_D';
const COMPANY_INN_KEY = 'UF_CRM_OP_INN';

/** Слепок портала: «Тип клиента» у компании и сделки, `op_inn` у компании. */
const makePortal = (items: Array<{ code: string; name: string; bitrixId: number }>): Portal =>
    ({
        company: {
            bitrixfields: [
                { code: 'op_client_type', bitrixId: 'OP_CLIENT_TYPE', items },
                { code: 'op_inn', bitrixId: 'OP_INN', items: [] },
            ],
        },
        bitrixDeal: { bitrixfields: [{ code: 'op_client_type', bitrixId: 'OP_CLIENT_TYPE_D', items }] },
    }) as unknown as Portal;

interface StoreOptions {
    items?: typeof ITEMS;
    company?: Record<string, unknown>;
    deal?: Record<string, unknown>;
    rqTypes?: RQ_TYPE[];
}

const makeStore = ({ items = ITEMS, company = {}, deal = {}, rqTypes = [] }: StoreOptions): AppStore => {
    const store = configureStore({
        reducer: { app: appReducer, portal: portalReducer, bxrq: bxrqReducer },
    }) as unknown as AppStore;
    loadDeal(store, { company, deal });
    loadPortal(store, makePortal(items));
    loadRequisites(store, rqTypes);
    return store;
};

describe('предложение «Создать реквизиты по ИНН» на сторе', () => {
    it('реквизитов нет, в op_inn ИНН вместе с КПП: в предложение идут только 10 цифр ИНН', () => {
        const store = makeStore({ company: { [COMPANY_INN_KEY]: '7707083893/770701001' } });
        expect(selectRqFromInnOffer(store.getState())).toEqual({ inn: '7707083893' });
    });

    it('у компании есть реквизит: предложения нет', () => {
        const store = makeStore({ company: { [COMPANY_INN_KEY]: '7707083893' }, rqTypes: [RQ_TYPE.ORGANIZATION] });
        expect(selectRqFromInnOffer(store.getState())).toBeNull();
    });

    it('коды пунктов нестандартные: вариантов типа нет, предложения нет', () => {
        const store = makeStore({
            items: [{ code: 'own', name: 'Свои', bitrixId: 91 }],
            company: { [COMPANY_INN_KEY]: '7707083893' },
        });
        expect(selectRqFromInnTypeOptions(store.getState())).toEqual([]);
        expect(selectRqFromInnOffer(store.getState())).toBeNull();
    });
});

describe('заданный тип клиента на сторе', () => {
    it('в компании не задан, в сделке «Адвокаты»: код и подпись пункта как записаны', () => {
        const store = makeStore({ deal: { [DEAL_TYPE_KEY]: 35 } });
        expect(selectRqFromInnCurrentType(store.getState())).toEqual({
            code: 'layer',
            name: 'Адвокаты',
            source: 'deal',
        });
    });

    it('в компании задан: компания ведёт', () => {
        const store = makeStore({ company: { [COMPANY_TYPE_KEY]: 33 }, deal: { [DEAL_TYPE_KEY]: 35 } });
        expect(selectRqFromInnCurrentType(store.getState())).toEqual({
            code: 'state',
            name: 'Бюджетники',
            source: 'company',
        });
    });

    it('нигде не задан: null', () => {
        expect(selectRqFromInnCurrentType(makeStore({}).getState())).toBeNull();
    });
});
