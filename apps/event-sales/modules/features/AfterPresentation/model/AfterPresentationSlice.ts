import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { PresentationDesireChoice } from '@workspace/event-sales-flow';
import {
    composeSurveyBlockValue,
    EMPTY_SURVEY_BLOCK,
    type SurveyBlockDraft,
} from '../lib/check-presentation.blocks';
import {
    composeDesireValue,
    desireDraftFromValue,
    type DesireDraft,
} from '../lib/check-presentation.desire';
import {
    CheckPresentationItem,
    CheckPresentationValue,
} from '../type/check-presentation-type';

export type AfterPresentationState = typeof initialState;

/**
 * Отчёт о презентации (02.12.2026): форма стоит на месте комментария
 * отчёта о событии, а не модальным окном. Ответы правятся прямо в форме
 * (`answers`), при отправке отчёта фиксируются снимком (`committed`) и
 * пишутся в карточку клиента (submitCheckPresentation).
 */
export const initialState = {
    checkPresentation: {
        items: [] as CheckPresentationItem[],
        /** рабочая копия ответов (редактируется в форме), ключ — id поля */
        answers: {} as Record<string, CheckPresentationValue>,
        /** снимок ответов, записанный в карточку и уходящий в payload */
        committed: {} as Record<string, CheckPresentationValue>,
        /**
         * Черновики блоков с подвопросами (02.09): собственный текст,
         * ответы по подвопросам, развёрнут ли блок. Значение поля CRM из
         * черновика собирается в `answers` при каждой правке — всё, что
         * читает ответы (persist, payload, сводка), видит одну строку.
         */
        blocks: {} as Record<string, SurveyBlockDraft>,
        /**
         * Черновики пункта «Желание» (выбор и причина как набрана). Значение
         * поля собирается в `answers` так же, как у блоков: причина в
         * черновике хранится сырой, иначе сборка съедала бы пробел в конце
         * набираемого слова.
         */
        desire: {} as Record<string, DesireDraft>,
    },
    initialized: false as boolean,
    /** ответы записаны в карточку и зафиксированы — отчёт можно отправлять */
    isConfirmed: false as boolean,
    /** идёт запись ответов в карточку (шаг отправки отчёта) */
    isSaving: false as boolean,
    /**
     * Отправку уже пытались — подсвечивать незаполненные обязательные
     * пункты. До первой попытки форма не кричит красным на пустые поля.
     */
    showMissing: false as boolean,
    /**
     * Что случилось с записью ответов в поля клиента: полный провал (отчёт
     * не отправлен, подтверждения нет) или частичный — часть сущностей не
     * приняла ответы, отправка продолжается с предупреждением.
     */
    persistError: null as string | null,
    /**
     * Портал уже отказал прямой записи в этом отчёте: следующее «Отправить»
     * отчёт не держит, даже если откажет снова, — ответы уедут payload'ом.
     */
    writeRefused: false as boolean,
    /**
     * Событие и клиент, к которым относятся ответы (`presentationReportEventKey`).
     * Открыли другое — ответы прошлого в форму не переезжают.
     */
    eventKey: null as string | null,
};

/** Ответы и флаги отправки одного отчёта — гаснут при смене события. */
const clearSession = (state: AfterPresentationState): void => {
    state.checkPresentation.answers = {};
    state.checkPresentation.committed = {};
    state.checkPresentation.blocks = {};
    state.checkPresentation.desire = {};
    state.isConfirmed = false;
    state.isSaving = false;
    state.showMissing = false;
    state.persistError = null;
    state.writeRefused = false;
};

/** Правка ответов снимает подтверждение — см. setAnswer. */
const touch = (state: AfterPresentationState): void => {
    state.isConfirmed = false;
    state.persistError = null;
};

/** Пересобрать значение блока после правки черновика. */
const recomposeBlock = (state: AfterPresentationState, id: string): void => {
    const item = state.checkPresentation.items.find(entry => entry.id === id);
    const draft = state.checkPresentation.blocks[id] ?? EMPTY_SURVEY_BLOCK;
    state.checkPresentation.answers[id] = composeSurveyBlockValue(
        item?.questions ?? [],
        draft,
    );
    touch(state);
};

/**
 * Черновик «Желания»: свой, а если его ещё нет — разобранное значение
 * поля (ответ мог прийти мимо формы — синхронизацией ручной правки).
 */
const currentDesire = (
    state: AfterPresentationState,
    id: string,
): DesireDraft =>
    state.checkPresentation.desire[id] ??
    desireDraftFromValue(state.checkPresentation.answers[id]);

/** Записать черновик «Желания» и собрать из него значение поля. */
const applyDesire = (
    state: AfterPresentationState,
    id: string,
    draft: DesireDraft,
): void => {
    state.checkPresentation.desire[id] = draft;
    state.checkPresentation.answers[id] = composeDesireValue(draft);
    touch(state);
};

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
         * обязана открыться чистой. То же событие — ответы остаются.
         */
        bindToEvent: (
            state: AfterPresentationState,
            action: PayloadAction<{ key: string }>,
        ) => {
            if (state.eventKey === action.payload.key) return;
            clearSession(state);
            state.eventKey = action.payload.key;
        },
        /** сброс перед новым событием (items/initialized сохраняем — грузятся раз на портал) */
        resetForNewEvent: (state: AfterPresentationState) => {
            clearSession(state);
            state.eventKey = null;
        },
        /**
         * Полный сброс (reloadApp): в отличие от resetForNewEvent гасит и
         * initialized — initCheckPresentation на свежем setPortal перечитает
         * состав формы, а не отсечётся флагом прошлой сессии.
         */
        reset: () => initialState,
    },
});

export const afterPresentationReducer = afterPresentationSlice.reducer;
export const afterPresentationActions = afterPresentationSlice.actions;
