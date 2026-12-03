export enum CheckPresentationFieldType {
    /** Пункт отчёта: одно текстовое поле формы — одно поле CRM. */
    STRING = 'string',
    /** Плановая дата покупки. */
    DATE = 'date',
    /**
     * Пункт «Желание работать с Гарантом» (02.12.2026): переключатель
     * «Хочу / Не хочу / Не выяснил» и причина. В поле CRM — один текст с
     * префиксом выбора (`buildDesireAnswer` пакета флоу).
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
     * Вопросы пункта (состав — набор бэка).
     *
     * С 03.12.2026 у КАЖДОГО пункта одно поле: вопросы — его плейсхолдер и
     * подсказка на заголовке, отдельными полями они не разворачиваются.
     * Шаблон вопросов в само значение не сеется: поле открывается пустым,
     * и «заполнено» значит «менеджер что-то написал».
     */
    questions?: string[];
}
