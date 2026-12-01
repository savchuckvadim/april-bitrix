import {
    configureStore,
    createListenerMiddleware,
    type ListenerMiddlewareInstance,
} from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { appReducer } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { bxrqActions, bxrqReducer } from '@/modules/entities/bx-rq/model/BxRqSlice';
import {
    CONTRACT_RQ_GROUP,
    RQ_TYPE,
    type RqBundle,
    type RqRecord,
} from '@/modules/entities/bx-rq/model/types';
import { selectClientCard } from '@/modules/entities/client-card/model/selectors';
import {
    offerDocumentActions,
    offerDocumentReducer,
} from '@/modules/entities/offer-document/model/OfferDocumentSlice';
import { EMPTY_RECIPIENT } from '@/modules/entities/offer-document/model/types';
import { portalReducer } from '@/modules/entities/portal/model/PortalSlice';
import {
    loadDeal,
    loadPortal,
    makePortal,
} from '@/modules/features/client-type-prompt/lib/__fixtures__/prompt-store';
import type { RootState } from '../../store';
import { setupRecipientInnListener } from '../recipient-inn.listener';

const INN_ORG = '7707083893';
const INN_NEW = '5001007329';
const INN_TYPED = '500100732259';
const COMPANY_INN = 'UF_CRM_OP_INN';

/** Слепок портала: тип клиента из общей заготовки плюс поле ИНН у компании. */
const innPortal = () => {
    const portal = makePortal() as unknown as { company: { bitrixfields: unknown[] } };
    portal.company.bitrixfields.push({ code: 'op_inn', bitrixId: 'OP_INN', items: [] });
    return portal as unknown as Parameters<typeof loadPortal>[1];
};

const rq = (id: number, type: RQ_TYPE, inn: string): RqRecord =>
    ({
        bx_id: id,
        type,
        fields: [
            {
                type: 'string',
                name: 'ИНН',
                value: inn,
                code: 'inn',
                isRequired: false,
                includes: [type],
                group: CONTRACT_RQ_GROUP.RQ,
                isActive: true,
                isDisable: false,
                order: 1,
            },
        ],
    }) as unknown as RqRecord;

const group = (type: RQ_TYPE.ORGANIZATION | RQ_TYPE.IP | RQ_TYPE.FIZ, items: RqRecord[]) => {
    const template = { bx_id: -1, type, fields: [] } as unknown as RqRecord;
    return { items: items.length ? items : [template], default: template };
};

const ORG = rq(1, RQ_TYPE.BUDGET, INN_ORG);
const ORG_NEW = rq(2, RQ_TYPE.BUDGET, INN_NEW);

/** У компании два реквизита бюджетной организации, у физлица и ИП реквизитов нет. */
const bundle = (): RqBundle =>
    ({
        [RQ_TYPE.ORGANIZATION]: group(RQ_TYPE.ORGANIZATION, [ORG, ORG_NEW]),
        [RQ_TYPE.IP]: group(RQ_TYPE.IP, []),
        [RQ_TYPE.FIZ]: group(RQ_TYPE.FIZ, []),
        current: null,
    }) as unknown as RqBundle;

/** Сделка бюджетника: текущий реквизит ORG, его ИНН записан в компании. */
const makeStore = () => {
    const listenerMiddleware = createListenerMiddleware();
    const store = configureStore({
        reducer: {
            app: appReducer,
            portal: portalReducer,
            bxrq: bxrqReducer,
            offerDocument: offerDocumentReducer,
        },
        middleware: getDefault => getDefault().concat(listenerMiddleware.middleware),
    }) as unknown as AppStore;
    setupRecipientInnListener(listenerMiddleware as ListenerMiddlewareInstance);
    loadDeal(store, { company: { [COMPANY_INN]: INN_ORG } });
    loadPortal(store, innPortal());
    store.dispatch(bxrqActions.setFetched({ bxrq: bundle() }));
    store.dispatch(bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.BUDGET, currentRqId: 1 }));
    return store;
};

type Store = ReturnType<typeof makeStore>;

/** Первый вход на экран КП: поле «Кому» заполнено. */
const openOfferScreen = (store: Store, inn: string) =>
    store.dispatch(
        offerDocumentActions.setDefaults({ recipient: { ...EMPTY_RECIPIENT, inn }, invoice: {} }),
    );

const recipientInn = (store: Store) => store.getState().offerDocument.recipient.inn;
const headerInn = (store: Store) => selectClientCard(store.getState() as unknown as RootState).inn;

describe('ИНН в «Кому» идёт за текущим ИНН клиента', () => {
    it('до первого входа на экран КП слушатель поле не трогает', () => {
        const store = makeStore();
        store.dispatch(bxrqActions.setCurrentItem({ item: ORG_NEW }));
        expect(recipientInn(store)).toBe('');
    });

    it('выбрали другой реквизит: в «Кому» его ИНН', () => {
        const store = makeStore();
        openOfferScreen(store, INN_ORG);

        store.dispatch(bxrqActions.setCurrentItem({ item: ORG_NEW }));

        expect(headerInn(store)).toBe(INN_NEW);
        expect(recipientInn(store)).toBe(INN_NEW);
    });

    it('бюджетника сменили на физлицо без реквизитов: ИНН организации уходит из шапки и из «Кому»', () => {
        const store = makeStore();
        openOfferScreen(store, INN_ORG);
        expect(headerInn(store)).toBe(INN_ORG);

        store.dispatch(bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.FIZ }));

        expect(headerInn(store)).toBeNull();
        expect(recipientInn(store)).toBe('');
    });

    it('реквизитов у типа нет: ИНН, введённый менеджером в «Кому», остаётся', () => {
        const store = makeStore();
        openOfferScreen(store, INN_ORG);
        store.dispatch(bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.FIZ }));

        store.dispatch(offerDocumentActions.setRecipientField({ field: 'inn', value: INN_TYPED }));
        store.dispatch(offerDocumentActions.setRecipientField({ field: 'companyName', value: 'Иванов И. И.' }));

        expect(recipientInn(store)).toBe(INN_TYPED);
    });

    it('у реквизита есть ИНН: менеджер может заменить его в «Кому», замена держится', () => {
        const store = makeStore();
        openOfferScreen(store, INN_ORG);

        store.dispatch(offerDocumentActions.setRecipientField({ field: 'inn', value: INN_TYPED }));
        store.dispatch(offerDocumentActions.setRecipientField({ field: 'companyName', value: 'Иванов И. И.' }));

        expect(recipientInn(store)).toBe(INN_TYPED);
    });

    it('после замены выбрали другой реквизит: в «Кому» снова ИНН реквизита', () => {
        const store = makeStore();
        openOfferScreen(store, INN_ORG);
        store.dispatch(offerDocumentActions.setRecipientField({ field: 'inn', value: INN_TYPED }));

        store.dispatch(bxrqActions.setCurrentItem({ item: ORG_NEW }));

        expect(recipientInn(store)).toBe(INN_NEW);
        expect(store.getState().offerDocument.recipientInnManual).toBe(false);
    });

    it('вернули тип с реквизитами: в «Кому» снова ИНН его реквизита', () => {
        const store = makeStore();
        openOfferScreen(store, INN_ORG);
        store.dispatch(bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.FIZ }));
        store.dispatch(offerDocumentActions.setRecipientField({ field: 'inn', value: INN_TYPED }));

        store.dispatch(bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.BUDGET, currentRqId: 1 }));

        expect(recipientInn(store)).toBe(INN_ORG);
    });
});
