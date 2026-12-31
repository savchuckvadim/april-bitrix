import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { appActions } from '@/modules/app/model/AppSlice';
// прямым путём: баррель тянет thunk'и
import { serviceOfferActions } from '@/modules/entities/service-offer/model/ServiceOfferSlice';
import type { DealSendWarning } from '../lib/deal-send-warnings.util';
import type { SavedBuild } from './saved-build';

export type DealSendStatus = 'idle' | 'sending' | 'done' | 'error';

/** Что делает отправка: ждёт ответ бэка или ждёт, пока запись дойдёт до сделки. */
export type DealSendPhase = 'request' | 'write';

export interface DealSendState {
    status: DealSendStatus;
    phase: DealSendPhase | null;
    /** Новая сделка создаётся дольше обычного: менеджеру об этом сказано */
    isCreationSlow: boolean;
    error: string | null;
    /**
     * Ключ незавершённой попытки создать сделку. Остаётся после сбоя, чтобы
     * повтор не завёл вторую сделку; сбрасывается, когда сделка создана.
     */
    requestKey: string | null;
    /**
     * Причина последнего сбоя, который ещё висит объявлением на экранах
     * документов: сбрасывается успешной отправкой или закрытием объявления.
     * Новая отправка его не трогает, поэтому «Пересохранить» не прячет объявление
     * до результата.
     */
    failure: string | null;
    /**
     * Сбой не чинится пересохранением: сохранялся период отдела сервиса, из
     * которого уже ушли, или документ ждёт сохранение, которое ещё идёт
     */
    isFailureFinal: boolean;
    /**
     * Последний сбой — несохранённая сборка (слепок): поля в сделку дошли. Форма
     * счёта пишет слепок сама, и об этом сбое говорит она.
     */
    isBuildNotSaved: boolean;
    /**
     * «Далее» нажали, пока шла отправка: сразу после неё уйдёт ещё одна, с
     * актуальным состоянием сборки (две отправки подряд не теряют правки).
     */
    resaveQueued: boolean;
    /** Последняя отправка: куда ушло и что не записалось в сделку */
    lastDealId: number | null;
    lastCreated: boolean;
    warnings: DealSendWarning[];
    /** Что подтверждённо лежит в сделке; null — неизвестно, сохранять нужно */
    saved: SavedBuild | null;
    /**
     * Отпечаток последней отправки (dealWritePrintOf): что она унесла в сделку, даже
     * если итог записи неизвестен. null — отправки не было, она идёт, либо в сделке
     * более позднее сохранение.
     */
    sent: string | null;
}

const initialState: DealSendState = {
    status: 'idle',
    phase: null,
    isCreationSlow: false,
    error: null,
    requestKey: null,
    failure: null,
    isFailureFinal: false,
    isBuildNotSaved: false,
    resaveQueued: false,
    lastDealId: null,
    lastCreated: false,
    warnings: [],
    saved: null,
    sent: null,
};

const dealSendSlice = createSlice({
    name: 'dealSend',
    initialState,
    reducers: {
        started(state: DealSendState, action: PayloadAction<{ requestKey: string | null }>) {
            state.status = 'sending';
            state.phase = 'request';
            state.isCreationSlow = false;
            state.error = null;
            state.isBuildNotSaved = false;
            state.warnings = [];
            state.sent = null;
            state.requestKey = action.payload.requestKey;
        },
        /** Битрикс отвечает медленно: сделка создаётся очередью бэка */
        creationSlowed(state: DealSendState) {
            state.isCreationSlow = true;
        },
        /** Сделка создана: ключ попытки отработал */
        dealCreated(state: DealSendState) {
            state.requestKey = null;
            state.isCreationSlow = false;
        },
        /** Бэк принял запись, ждём, когда поля и строки лягут в сделку */
        writing(state: DealSendState) {
            state.phase = 'write';
        },
        done(
            state: DealSendState,
            action: PayloadAction<{
                dealId: number;
                created: boolean;
                warnings: DealSendWarning[];
                sent: string | null;
            }>,
        ) {
            state.status = 'done';
            state.phase = null;
            state.failure = null;
            state.lastDealId = action.payload.dealId;
            state.lastCreated = action.payload.created;
            state.warnings = action.payload.warnings;
            state.sent = action.payload.sent;
        },
        failed(state: DealSendState, action: PayloadAction<string>) {
            state.status = 'error';
            state.phase = null;
            state.error = action.payload;
            state.failure = action.payload;
            state.isFailureFinal = false;
            state.isBuildNotSaved = false;
            // часть полей могла дойти: что лежит в сделке, теперь неизвестно
            state.saved = null;
        },
        /** Объявление без «Пересохранить»: сама отправка идёт дальше или уже закончилась */
        failureNoted(state: DealSendState, action: PayloadAction<string>) {
            state.failure = action.payload;
            state.isFailureFinal = true;
        },
        /**
         * Отправка закончилась сбоем, когда на экране уже другой период отдела
         * сервиса: его состояние не меняется, о прежнем говорит объявление
         */
        leftPeriodFailed(state: DealSendState, action: PayloadAction<string>) {
            state.status = 'idle';
            state.phase = null;
            state.failure = action.payload;
            state.isFailureFinal = true;
        },
        /** Сделка записана, слепок сборки не сохранился: сбой с пометкой, кто о нём скажет */
        buildNotSaved(state: DealSendState, action: PayloadAction<string>) {
            state.status = 'error';
            state.phase = null;
            state.error = action.payload;
            state.failure = action.payload;
            state.isFailureFinal = false;
            state.isBuildNotSaved = true;
            state.saved = null;
        },
        /** Запись дошла до сделки: она равна этой сборке; null — дошла ли, неизвестно */
        saved(state: DealSendState, action: PayloadAction<SavedBuild | null>) {
            state.saved = action.payload;
        },
        /** Объявление «Сделка не сохранена» закрыто менеджером */
        failureDismissed(state: DealSendState) {
            state.failure = null;
        },
        /** Отправка уже идёт: ещё одна встанет в очередь за ней */
        resaveQueued(state: DealSendState) {
            state.resaveQueued = true;
        },
        /** Очередная отправка взята в работу */
        resaveTaken(state: DealSendState) {
            state.resaveQueued = false;
        },
        reset(state: DealSendState) {
            state.status = 'idle';
            state.phase = null;
            state.error = null;
        },
    },
    extraReducers: builder => {
        // обновление приложения перечитывает сделку: её могли поменять в Битриксе
        builder.addCase(appActions.reload, (state: DealSendState) => {
            state.saved = null;
        });
        // открыт другой период отдела сервиса: итог и замечания прежнего к нему не относятся,
        // а «Пересохранить» записало бы в сделку уже его
        builder.addCase(serviceOfferActions.periodOpened, (state: DealSendState) => {
            if (state.status !== 'sending') state.status = 'idle';
            state.error = null;
            state.warnings = [];
            state.saved = null;
            state.sent = null;
            state.failure = null;
            state.resaveQueued = false;
        });
    },
});

export const dealSendActions = dealSendSlice.actions;
export const dealSendReducer = dealSendSlice.reducer;
