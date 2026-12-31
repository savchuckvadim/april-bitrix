import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { ufKey } from '@workspace/pbx';
import { APP_DEP, type AppState } from '@/modules/app/model/AppSlice';
import type { PBXField } from '../../portal/model/dto';
import type { V1Record } from '../../snapshot/lib/v1/types';
import { SERVICE_OFFER_SMART_TYPE, type ServiceOfferStatus, type ServicePeriodMode } from './types';

export interface ServiceOfferState {
    status: ServiceOfferStatus;
    /** Что не получилось с периодом: список не прочитан, период не открылся, поля не записались */
    error: string | null;
    /** Какой период открыт в конструкторе */
    mode: ServicePeriodMode;
    /** Элемент смарта «следующего периода»; null — ещё не создан */
    smartId: number | null;
    hasDealSnapshot: boolean;
    hasSmartSnapshot: boolean;
    /** Идёт переключение периода (загрузка слепка и элемента смарта) */
    switching: boolean;
    /** Поля смарта на портале; null — следующий период в этой сессии не открывали */
    fields: PBXField[] | null;
    /** Значения полей документов следующего периода, ключ — `UF_CRM_<bitrixId>` */
    values: Record<string, unknown>;
    /** Введено до создания элемента смарта (ключ — `bitrixCamelId`): уйдёт в него сразу после создания */
    pending: Record<string, unknown>;
    /** Сборка периода, из которого ушли: вернётся на экран, если своей записи на сервере у него нет */
    parked: Partial<Record<ServicePeriodMode, V1Record>>;
}

/** Открыт период: есть ли у него своя запись, у следующего — поля и значения его элемента смарта. */
export type PeriodOpenedPayload = { hasSnapshot: boolean } & (
    | { mode: 'deal' }
    | {
          mode: 'smart';
          smartId: number | null;
          fields: PBXField[];
          values: Record<string, unknown>;
          /** Вариант, открытый в слепке прежнего конструктора; новый слепок называет его сам */
          variantSmartId?: number | null;
      }
);

const initialState: ServiceOfferState = {
    status: 'idle',
    error: null,
    mode: 'deal',
    smartId: null,
    hasDealSnapshot: false,
    hasSmartSnapshot: false,
    switching: false,
    fields: null,
    values: {},
    pending: {},
    parked: {},
};

export const serviceOfferSlice = createSlice({
    name: 'serviceOffer',
    initialState,
    reducers: {
        loading(state: ServiceOfferState) {
            state.status = 'loading';
            state.error = null;
        },
        loaded(
            state: ServiceOfferState,
            action: PayloadAction<{ smartId: number | null; hasDealSnapshot: boolean; hasSmartSnapshot: boolean }>,
        ) {
            // период уже открывали: прочитанное тогда свежее списка, который запрашивал вход
            if (state.status === 'ready') return;
            state.smartId = action.payload.smartId;
            state.hasDealSnapshot = action.payload.hasDealSnapshot;
            state.hasSmartSnapshot = action.payload.hasSmartSnapshot;
            state.status = 'ready';
        },
        /** Список записей на входе не прочитался: какие периоды сохранены, неизвестно */
        failed(state: ServiceOfferState, action: PayloadAction<string>) {
            if (state.status === 'ready') return;
            state.status = 'error';
            state.error = action.payload;
        },
        /** Период не переключён или его поля не записались: открытый остаётся как есть */
        refused(state: ServiceOfferState, action: PayloadAction<string>) {
            state.error = action.payload;
            state.switching = false;
        },
        /** Из периода уходят: его сборка с экрана; строк нет — null */
        periodLeft(state: ServiceOfferState, action: PayloadAction<V1Record | null>) {
            if (action.payload) state.parked[state.mode] = action.payload;
            else delete state.parked[state.mode];
        },
        /**
         * Период открыт: поля его документов уже в сторе. По этому действию слайсы
         * документов (договор, КП, отчёт о поставке, поставщик, номер счёта)
         * забывают значения прежнего периода.
         */
        periodOpened(state: ServiceOfferState, action: PayloadAction<PeriodOpenedPayload>) {
            const opened = action.payload;
            state.mode = opened.mode;
            state.status = 'ready';
            state.error = null;
            if (opened.mode === 'deal') {
                state.hasDealSnapshot = opened.hasSnapshot;
                return;
            }
            // элемента как не было, так и нет, а период уже открывали: введённое в нём ждёт дальше
            const isReturn = state.fields !== null && state.smartId === null && opened.smartId === null;
            state.hasSmartSnapshot = opened.hasSnapshot;
            state.smartId = opened.smartId;
            state.fields = opened.fields;
            if (isReturn) return;
            state.values = opened.values;
            state.pending = {};
        },
        /** Поля следующего периода записаны или прочитаны заново */
        valuesPatched(state: ServiceOfferState, action: PayloadAction<Record<string, unknown>>) {
            Object.assign(state.values, action.payload);
        },
        pendingAdded(state: ServiceOfferState, action: PayloadAction<Record<string, unknown>>) {
            Object.assign(state.pending, action.payload);
        },
        /** Ждавшие поля записаны; то, что за это время ввели заново, ждёт дальше */
        pendingWritten(state: ServiceOfferState, action: PayloadAction<Record<string, unknown>>) {
            for (const [key, value] of Object.entries(action.payload)) {
                if (state.pending[key] === value) delete state.pending[key];
            }
        },
        /** Ждавшие поля не записались: в сторе их значений больше нет, повторный ввод их запишет */
        pendingDropped(state: ServiceOfferState) {
            for (const field of state.fields ?? []) {
                if (field.bitrixCamelId in state.pending) delete state.values[ufKey(field)];
            }
            state.pending = {};
        },
        /** Смарт создан отправкой (deal-send target smart) */
        setSmartId(state: ServiceOfferState, action: PayloadAction<number | null>) {
            state.smartId = action.payload;
            if (action.payload) state.hasSmartSnapshot = true;
        },
        switching(state: ServiceOfferState, action: PayloadAction<boolean>) {
            state.switching = action.payload;
            if (action.payload) state.error = null;
        },
        /**
         * ⟳ в той же сделке: список записей прочитается заново. Начатый и ещё не
         * сохранённый следующий период остаётся: больше он нигде не лежит.
         */
        reloaded(state: ServiceOfferState) {
            state.status = 'idle';
            state.error = null;
        },
        /** Новая сделка в плейсменте (setAppData-слушатель) */
        reset() {
            return initialState;
        },
    },
});

export const serviceOfferActions = serviceOfferSlice.actions;
export const serviceOfferReducer = serviceOfferSlice.reducer;

interface WithServiceOffer {
    serviceOffer: ServiceOfferState;
    app: AppState;
}

export const selectServiceOffer = (state: WithServiceOffer) => state.serviceOffer;
export const selectServicePeriod = (state: WithServiceOffer) => state.serviceOffer.mode;
/** Период переключается: сборка на экране вот-вот сменится, сохранять и печатать её нельзя. */
export const selectIsPeriodSwitching = (state: WithServiceOffer): boolean => state.serviceOffer.switching;

/** Открыт «следующий период» сервисного отдела: документы и отправка идут в смарт. */
export const selectIsServiceSmartMode = (state: WithServiceOffer): boolean =>
    state.app.department === APP_DEP.SERVICE && state.serviceOffer.mode === 'smart';

/** Элемент смарта для слепка/заявки: только в режиме «следующий период» */
export const selectServiceSmartId = (state: WithServiceOffer): number | null =>
    selectIsServiceSmartMode(state) ? state.serviceOffer.smartId : null;

/** Куда отправлять сборку: смарт service_offer или сделка (target не нужен). */
export const selectServiceTarget = (
    state: WithServiceOffer,
): { kind: 'smart'; smartType: string; smartId: number | null } | null =>
    selectIsServiceSmartMode(state)
        ? { kind: 'smart', smartType: SERVICE_OFFER_SMART_TYPE, smartId: state.serviceOffer.smartId }
        : null;
