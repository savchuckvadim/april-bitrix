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
import type {
    CheckPresentationItem,
    CheckPresentationValue,
} from '../type/check-presentation-type';

/**
 * Состояние отчёта о презентации (02.12.2026) и правки над ним, общие для
 * редьюсеров слайса. Форма стоит на месте комментария отчёта о событии:
 * ответы правятся прямо в форме (`answers`), при отправке фиксируются
 * снимком (`committed`) и пишутся в карточку клиента
 * (submitCheckPresentation).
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
    /**
     * Отчёт с этими ответами отправлен — id операции отправки. Ответы при
     * этом остаются на экране и в стейте («Повторить» шлёт их же), но
     * следующее открытие события начнёт с чистой формы — даже того же
     * (новое событие того же клиента). Ставится при записи конверта, до
     * финиша; отчёт не ушёл или операция упала — признак снимается
     * (`markUnsent`), и ответы снова ждут менеджера в том же деле.
     */
    sentOperationId: null as string | null,
};

export type AfterPresentationState = typeof initialState;

/** Ответы и флаги отправки одного отчёта — гаснут при смене события. */
export const clearSession = (state: AfterPresentationState): void => {
    state.checkPresentation.answers = {};
    state.checkPresentation.committed = {};
    state.checkPresentation.blocks = {};
    state.checkPresentation.desire = {};
    state.isConfirmed = false;
    state.isSaving = false;
    state.showMissing = false;
    state.persistError = null;
    state.writeRefused = false;
    state.sentOperationId = null;
};

/** Правка ответов снимает подтверждение — см. setAnswer. */
export const touch = (state: AfterPresentationState): void => {
    state.isConfirmed = false;
    state.persistError = null;
};

/** Пересобрать значение блока после правки черновика. */
export const recomposeBlock = (
    state: AfterPresentationState,
    id: string,
): void => {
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
export const currentDesire = (
    state: AfterPresentationState,
    id: string,
): DesireDraft =>
    state.checkPresentation.desire[id] ??
    desireDraftFromValue(state.checkPresentation.answers[id]);

/** Записать черновик «Желания» и собрать из него значение поля. */
export const applyDesire = (
    state: AfterPresentationState,
    id: string,
    draft: DesireDraft,
): void => {
    state.checkPresentation.desire[id] = draft;
    state.checkPresentation.answers[id] = composeDesireValue(draft);
    touch(state);
};
