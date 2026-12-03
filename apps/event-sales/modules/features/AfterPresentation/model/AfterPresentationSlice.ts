import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { PresentationDesireChoice } from '@workspace/event-sales-flow';
import { EMPTY_SURVEY_BLOCK } from '../lib/check-presentation.blocks';
import {
    CheckPresentationItem,
    CheckPresentationValue,
} from '../type/check-presentation-type';
import {
    applyDesire,
    clearSession,
    currentDesire,
    initialState,
    recomposeBlock,
    touch,
    type AfterPresentationState,
} from './after-presentation.state';

export { initialState, type AfterPresentationState };

const afterPresentationSlice = createSlice({
    name: 'afterPresentation',
    initialState,
    reducers: {
        setInitialized: (
            state: AfterPresentationState,
            action: PayloadAction<{ items: CheckPresentationItem[] }>,
        ) => {
            state.checkPresentation.items = action.payload.items;
            state.initialized = true;
        },
        setAnswer: (
            state: AfterPresentationState,
            action: PayloadAction<{
                id: string;
                value: CheckPresentationValue;
            }>,
        ) => {
            state.checkPresentation.answers[action.payload.id] =
                action.payload.value;
            // Значение задано целиком — черновик «Желания» разберётся из него.
            delete state.checkPresentation.desire[action.payload.id];
            /*
             * Правка ответов снимает подтверждение: отчёт уйдёт ровно с тем,
             * что на экране, — при отправке ответы снова зафиксируются и
             * запишутся в карточку.
             */
            touch(state);
        },
        /** Собственный текст блока (свёрнутый режим или общий ответ). */
        setBlockText: (
            state: AfterPresentationState,
            action: PayloadAction<{ id: string; text: string }>,
        ) => {
            const current =
                state.checkPresentation.blocks[action.payload.id] ??
                EMPTY_SURVEY_BLOCK;
            state.checkPresentation.blocks[action.payload.id] = {
                ...current,
                text: action.payload.text,
            };
            recomposeBlock(state, action.payload.id);
        },
        /** Ответ на подвопрос блока по его индексу. */
        setBlockSub: (
            state: AfterPresentationState,
            action: PayloadAction<{ id: string; index: number; text: string }>,
        ) => {
            const current =
                state.checkPresentation.blocks[action.payload.id] ??
                EMPTY_SURVEY_BLOCK;
            state.checkPresentation.blocks[action.payload.id] = {
                ...current,
                sub: { ...current.sub, [action.payload.index]: action.payload.text },
            };
            recomposeBlock(state, action.payload.id);
        },
        /** «Развернуть подробно» / свернуть — вид, значение не меняется. */
        setBlockExpanded: (
            state: AfterPresentationState,
            action: PayloadAction<{ id: string; expanded: boolean }>,
        ) => {
            const current =
                state.checkPresentation.blocks[action.payload.id] ??
                EMPTY_SURVEY_BLOCK;
            state.checkPresentation.blocks[action.payload.id] = {
                ...current,
                expanded: action.payload.expanded,
            };
        },
        /** «Хочу / Не хочу» — причина, набранная раньше, остаётся. */
        setDesireChoice: (
            state: AfterPresentationState,
            action: PayloadAction<{
                id: string;
                choice: PresentationDesireChoice;
            }>,
        ) => {
            applyDesire(state, action.payload.id, {
                ...currentDesire(state, action.payload.id),
                choice: action.payload.choice,
            });
        },
        /** Причина «Желания»: что понравилось / чего не хватило. */
        setDesireReason: (
            state: AfterPresentationState,
            action: PayloadAction<{ id: string; reason: string }>,
        ) => {
            applyDesire(state, action.payload.id, {
                ...currentDesire(state, action.payload.id),
                reason: action.payload.reason,
            });
        },
        /**
         * Ответ, записанный на портал МИМО формы (ручная правка поля в
         * «Полях сущности»). Пишем и в answers, и в committed: повторная
         * запись отчёта персистит committed целиком, и без синхронизации
         * она откатывала бы ручную правку прошлым ответом.
         */
        syncAnswer: (
            state: AfterPresentationState,
            action: PayloadAction<{
                id: string;
                value: CheckPresentationValue;
            }>,
        ) => {
            state.checkPresentation.answers[action.payload.id] =
                action.payload.value;
            state.checkPresentation.committed[action.payload.id] =
                action.payload.value;
            delete state.checkPresentation.desire[action.payload.id];
        },
        /** зафиксировать текущие ответы — их запишут в карточку и в payload */
        commitAnswers: (state: AfterPresentationState) => {
            state.checkPresentation.committed = {
                ...state.checkPresentation.answers,
            };
        },
        setConfirmed: (
            state: AfterPresentationState,
            action: PayloadAction<{ status: boolean }>,
        ) => {
            state.isConfirmed = action.payload.status;
        },
        setSaving: (
            state: AfterPresentationState,
            action: PayloadAction<{ status: boolean }>,
        ) => {
            state.isSaving = action.payload.status;
        },
        setShowMissing: (
            state: AfterPresentationState,
            action: PayloadAction<{ status: boolean }>,
        ) => {
            state.showMissing = action.payload.status;
        },
        /** Итог записи ответов на портал: null — записались все цели. */
        setPersistError: (
            state: AfterPresentationState,
            action: PayloadAction<{ message: string | null }>,
        ) => {
            state.persistError = action.payload.message;
        },
        /** Портал отказал прямой записи — следующая отправка её не ждёт. */
        setWriteRefused: (
            state: AfterPresentationState,
            action: PayloadAction<{ status: boolean }>,
        ) => {
            state.writeRefused = action.payload.status;
        },
        /**
         * Открыто событие (`key` — дело и клиент). Другое — ответы прошлого
         * гаснут: отправка по клиенту А могла встать на окне связи с
         * заявкой или чек-листе, менеджер ушёл к клиенту Б — его форма
         * обязана открыться чистой. То же событие — ответы остаются, если
         * отчёт с ними ещё не отправлен; отправленный в следующую форму
         * (даже «новое событие» того же клиента — ключ тот же) не переезжает.
         */
        bindToEvent: (
            state: AfterPresentationState,
            action: PayloadAction<{ key: string }>,
        ) => {
            if (
                state.eventKey === action.payload.key &&
                state.sentOperationId === null
            ) {
                return;
            }
            clearSession(state);
            state.eventKey = action.payload.key;
        },
        /**
         * Отчёт с этими ответами отправлен (операция `operationId`; ставится
         * при записи конверта, до финиша). Экран не трогается: «Повторить» и
         * «Вернуться к форме» работают с теми же ответами, чистая форма —
         * только на следующем открытии события.
         */
        markSent: (
            state: AfterPresentationState,
            action: PayloadAction<{ operationId: string }>,
        ) => {
            state.sentOperationId = action.payload.operationId;
        },
        /**
         * Отчёт не ушёл (отказ, конверт не записан, сбой, проведено не
         * целиком) или бэк сообщил о провале принятой операции: ответы снова
         * принадлежат делу и переживут «ушёл к списку и вернулся». Только
         * если признак ставила ЭТА операция — отчёт, начатый или
         * отправленный после неё, не трогаем.
         */
        markUnsent: (
            state: AfterPresentationState,
            action: PayloadAction<{ operationId: string }>,
        ) => {
            if (state.sentOperationId === action.payload.operationId) {
                state.sentOperationId = null;
            }
        },
        /** сброс перед новым событием (items/initialized сохраняем — грузятся раз на портал) */
        resetForNewEvent: (state: AfterPresentationState) => {
            clearSession(state);
            state.eventKey = null;
        },
    },
});

export const afterPresentationReducer = afterPresentationSlice.reducer;
export const afterPresentationActions = afterPresentationSlice.actions;
