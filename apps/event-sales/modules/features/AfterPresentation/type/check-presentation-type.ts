export enum CheckPresentationFieldType {
    /** Пункт с подвопросами: одно текстовое поле CRM на пункт. */
    STRING = 'string',
    /** Плановая дата покупки. */
    DATE = 'date',
    /**
     * Пункт «Желание работать с Гарантом» (02.12.2026): переключатель
     * «Хочу / Не хочу» и причина. В поле CRM — один текст с префиксом
     * выбора (`buildDesireAnswer` пакета флоу).
     */
    DESIRE = 'desire',
}

/** Значение ответа по пункту — строка в том виде, в каком её хранит форма. */
export type CheckPresentationValue = string;

export interface CheckPresentationItem {
    id: string;
    type: CheckPresentationFieldType;
    code: string;
    title: string;
    placeholder: string;
    required: boolean;
    order?: number;
    /**
     * Подвопросы пункта (переделка 02.09.2026, состав — набор бэка).
     *
     * Пункт — это Вопрос с несколькими подвопросами и ОДНИМ полем в CRM.
     * Подвопросы показываются тултипом на заголовке и плейсхолдером
     * пустого поля, а «развернуть подробно» делает каждый отдельным полем.
     * Шаблон вопросов в само значение не сеется: поле открывается пустым,
     * и «заполнено» значит «менеджер что-то написал».
     */
    questions?: string[];
}
