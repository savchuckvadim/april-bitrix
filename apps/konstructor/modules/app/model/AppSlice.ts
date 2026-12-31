import { IBXCompany, IBXDeal } from '@bitrix/domain';
import { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { PayloadAction, createAction, createSlice } from '@reduxjs/toolkit';

import type { BXUser } from '@workspace/bx';
// прямым путём, мимо барреля сделки: стору нужно только правило подписанта
import {
    initialAssigneeStatus,
    isCurrentAssignee,
    signerSourceOf,
    type AssigneeStatus,
} from '@/modules/entities/deal/lib/utils/document-signer.util';

export type AppState = typeof initialState;
export enum APP_DEP {
    SALES = 'sales',
    SERVICE = 'service',
}
const initialState = {
    domain: '',
    /** ID сделки из placement — вместе с domain ключ слепка bx_document_deals. */
    dealId: null as number | null,
    bitrix: {
        user: null as IBXUser | null,
        deal: null as IBXDeal | null,
        company: null as IBXCompany | null,
        /**
         * Ответственный сделки: от его лица подписаны документы. null — сделки
         * нет, ответственный и есть текущий пользователь или ещё не прочитан
         * (см. assigneeStatus).
         */
        assignedUser: null as IBXUser | null,
        /** Чтение ответственного сделки; правило подписанта — documentSignerOf. */
        assigneeStatus: 'none' as AssigneeStatus,
    },

    // отдел продаж по умолчанию; сервисный выставляет initPortal по категории сделки
    department: APP_DEP.SALES,
    initialized: false,
    isLoading: false,
    error: {
        status: false as boolean,
        message: '' as string,
    },
    isSuperUser: false as boolean,
    /** Встройка: код placement и карточка, из которой открыт конструктор */
    placement: null as AppPlacement | null,
    /** Идёт долгое действие (документ → сделка): экран загрузки поверх приложения */
    busy: null as string | null,
    /**
     * Окно «Документ будет подписан вами»: ответственного сделки прочитать не
     * удалось, формирование ждёт ответа менеджера. null — окна нет.
     */
    signerConfirm: null as SignerConfirm | null,
    /**
     * Экспресс-счёт начат плиткой «Счёт» в сделке без сохранённой сборки: строка
     * в памяти собрана его шагом «Параметры» и сборкой сделки ещё не стала.
     * Снимается после первого выданного счёта, при входе в полный поток и при
     * переинициализации.
     */
    expressInvoice: false as boolean,
    /** Сколько счетов сейчас выставляется: до ответа сервера период, в который ляжет счёт, не переключается */
    issuingInvoices: 0,
    /**
     * Вход из компании: поиск её открытой сделки «ОП Основная» прошёл, и сделки
     * нет. false — сделка есть, вход из сделки или поиск не удался (тогда,
     * есть ли сделка, неизвестно). На нём держится экспресс-счёт из компании:
     * он сам создаёт сделку и вторую открытую заводить не должен.
     */
    companyDealAbsent: false as boolean,
    /**
     * Сделку только что создал конструктор от лица менеджера (setDealId), а
     * прочитать её ещё не успели: её ответственный — этот менеджер.
     */
    createdDealAssigneeId: null as number | null,
};

/** Окно подтверждения подписи: имя того, кто подпишет вместо ответственного. */
export interface SignerConfirm {
    signerName: string;
}

/** Ответ в окне подписи: прочитать ответственного ещё раз или подписать своим именем. */
export type SignerConfirmChoice = 'retry' | 'self';

/** Где открыт конструктор. *_DETAIL_TAB — вкладка карточки, «маленький экран». */
export interface AppPlacement {
    code: string;
    entity: 'deal' | 'company' | null;
}

/**
 * Менеджер ответил в окне подписи. Окно закрывает редьюсер, ответ ждёт
 * askSignerFallback.
 */
const signerConfirmAnswered = createAction<SignerConfirmChoice>('app/signerConfirmAnswered');

export interface InitApp {
    domain: string;
    user: IBXUser;
    deal: IBXDeal | null;
    company: IBXCompany | null;
    dealId: number | null;
    placement?: AppPlacement | null;
    /** Вход из компании: поиск её открытой сделки прошёл и сделки нет */
    companyDealAbsent?: boolean;
}
const appSlice = createSlice({
    name: 'app',
    initialState,
    reducers: {
        setAppData: (
            state: AppState,
            action: PayloadAction<InitApp>,

        ) => {
            const payload = action.payload;
            state.domain = payload.domain;
            state.dealId = payload.dealId;
            state.bitrix.user = payload.user;
            state.bitrix.deal = payload.deal;
            state.bitrix.company = payload.company;
            state.bitrix.assignedUser = null;
            // ответственный сделки — другой сотрудник: читается сразу, документы его ждут
            state.bitrix.assigneeStatus = initialAssigneeStatus(signerSourceOf(state));
            state.placement = payload.placement ?? null;
            state.initialized = true;
            state.expressInvoice = false;
            state.companyDealAbsent = payload.companyDealAbsent ?? false;
            state.createdDealAssigneeId = null;
        },

        /** Плитка «Счёт» на старте (или вход на /express/* без неё): экспресс-счёт начат */
        expressInvoiceStarted: (state: AppState) => {
            state.expressInvoice = true;
        },
        /** Счёт выдан или менеджер ушёл в полный поток: строка в памяти — уже сборка сделки */
        expressInvoiceEnded: (state: AppState) => {
            state.expressInvoice = false;
        },
        invoiceIssueStarted: (state: AppState) => {
            state.issuingInvoices += 1;
        },
        /** Счёт выдан или отказ */
        invoiceIssueEnded: (state: AppState) => {
            state.issuingInvoices = Math.max(0, state.issuingInvoices - 1);
        },

        /**
         * Суперпользователь April (заводится в админке, «Суперюзеры»): правит
         * общедоступные шаблоны. Приходит с правами библиотеки (бэк смотрит
         * vendor_super_users).
         */
        setSuperUser: (state: AppState, action: PayloadAction<boolean>) => {
            state.isSuperUser = action.payload;
        },

        /** Подпись экрана загрузки; null — снять */
        setBusy: (state: AppState, action: PayloadAction<string | null>) => {
            state.busy = action.payload;
        },

        /**
         * Сделка создана отправкой из конструктора (deal-send без dealId). Её
         * ответственный — менеджер, от лица которого она создана: пока сделку не
         * прочитали, подписант — он (без окна «Документ будет подписан вами»).
         */
        setDealId: (state: AppState, action: PayloadAction<number>) => {
            state.dealId = action.payload;
            // у компании теперь есть сделка: признак «сделки нет» отработал
            state.companyDealAbsent = false;
            state.createdDealAssigneeId = Number(state.bitrix.user?.ID) || null;
            state.bitrix.assignedUser = null;
            state.bitrix.assigneeStatus = initialAssigneeStatus(signerSourceOf(state));
        },

        /**
         * Созданная из конструктора сделка прочитана из Битрикса: в компании без
         * сделки приложение получает её так же, как при старте внутри сделки.
         */
        setDeal: (state: AppState, action: PayloadAction<IBXDeal>) => {
            state.bitrix.deal = action.payload;
            state.dealId = Number(action.payload.ID);
            // сделка прочитана: её ответственный — из неё самой
            state.createdDealAssigneeId = null;
            state.bitrix.assignedUser = null;
            state.bitrix.assigneeStatus = initialAssigneeStatus(signerSourceOf(state));
        },
        /**
         * Ответственный сделки прочитан (слушатель deal-assignee или
         * ensureDocumentSigner). Сотрудник не ответственный текущей сделки
         * (ответ по прежней) — состояние не меняется.
         */
        assigneeLoaded: (state: AppState, action: PayloadAction<IBXUser>) => {
            if (!isCurrentAssignee(signerSourceOf(state), Number(action.payload.ID))) return;
            state.bitrix.assignedUser = action.payload;
            state.bitrix.assigneeStatus = 'ready';
        },
        /**
         * Ответственный с этим ID не прочитался: документы подписывает текущий
         * пользователь. Уже прочитанного параллельным чтением сбой не стирает.
         */
        assigneeFailed: (state: AppState, action: PayloadAction<number>) => {
            if (!isCurrentAssignee(signerSourceOf(state), action.payload)) return;
            if (state.bitrix.assigneeStatus === 'ready') return;
            state.bitrix.assignedUser = null;
            state.bitrix.assigneeStatus = 'failed';
        },
        /** Окно подписи открыто: формирование ждёт ответа (askSignerFallback). */
        signerConfirmOpened: (state: AppState, action: PayloadAction<SignerConfirm>) => {
            state.signerConfirm = action.payload;
        },
        setInitializedSuccess: (state: AppState, action: PayloadAction<{}>) => {
            state.initialized = true;
        },
        setInitializedError: (
            state: AppState,
            action: PayloadAction<{
                errorMessage: string;
            }>,
        ) => {
            state.initialized = true;
            state.error.status = true;
            state.error.message = action.payload.errorMessage;
        },
        setCleanError: (
            state: AppState,
            action: PayloadAction<{
                errorMessage: string;
            }>,
        ) => {
            state.error.status = false;
            state.error.message = '';
        },

        /** Точечная правка полей компании после записи в Битрикс (прогноз, статус). */
        patchCompany: (
            state: AppState,
            action: PayloadAction<Record<string, unknown>>,
        ) => {
            if (!state.bitrix.company) return;
            Object.assign(state.bitrix.company, action.payload);
        },

        /** Точечная правка полей сделки после записи на бэке (текущий ИНН и пул). */
        patchDeal: (
            state: AppState,
            action: PayloadAction<Record<string, unknown>>,
        ) => {
            if (!state.bitrix.deal) return;
            Object.assign(state.bitrix.deal, action.payload);
        },

        reload: (state: AppState, action: PayloadAction) => {
            state.initialized = false;
        },
        loading: (
            state: AppState,
            action: PayloadAction<{ status: boolean }>,
        ) => {
            state.isLoading = action.payload.status;
        },

        setDepartment: (state: AppState, action: PayloadAction<APP_DEP>) => {
            state.department = action.payload;
        },
    },
    extraReducers: builder => {
        // ответ в окне подписи: окно закрывается, формирование продолжается
        builder.addCase(signerConfirmAnswered, state => {
            state.signerConfirm = null;
        });
    },
});

export const appReducer = appSlice.reducer;

// Экспорт actions
/**
 * Событие старта: сессия портала открыта (или её нет — вне фрейма), домен
 * известен. Состояние не меняет: по нему слушатель запускает каталог, не
 * дожидаясь пользователя, сделки и компании.
 */
const portalSessionReady = createAction<{ domain: string }>(
    'app/portalSessionReady',
);

export const appActions = { ...appSlice.actions, portalSessionReady, signerConfirmAnswered };
