import { PBX_SALES_EVENT_FIELD_CODES } from '@workspace/event-sales-flow';

const CODES = PBX_SALES_EVENT_FIELD_CODES;

/** Подпись пункта в форме и короткий плейсхолдер поля. */
export interface ReportFieldCopy {
    /** Короткая подпись слева от поля. */
    label: string;
    /** Плейсхолдер в одну строку; полное описание — в подсказке «?». */
    placeholder?: string;
    /** Строки подсказки сверх вопросов пункта из набора бэка. */
    extraHint?: readonly string[];
}

/**
 * Подписи пунктов компактной формы (10.12.2026): короткие, обычным
 * регистром. Заголовки набора бэка (`PRESENTATION_REPORT_TEMPLATES`, КАПСОМ)
 * остаются в сводке карточки и в комментарии — форма их только
 * переименовывает на экране. Вопросы пункта — подсказкой «?» у подписи,
 * в поле — короткий плейсхолдер.
 *
 * Пункта здесь нет — подпись берётся из набора бэка как есть.
 */
export const REPORT_FIELD_COPY: Readonly<Record<string, ReportFieldCopy>> = {
    [CODES.op_pres_interlocutor_post]: {
        label: 'Собеседник',
        placeholder: 'Должность',
    },
    [CODES.op_5k_competitor]: {
        label: 'Сколько платят',
        placeholder: 'Сколько и за что платят сейчас',
        extraHint: [
            'Конкурентов и сроки отметьте рядом — в отчёт они допишутся сами.',
        ],
    },
    [CODES.op_xvost_desire]: { label: 'Желание работать с Гарантом' },
    [CODES.op_xvost_offered]: {
        label: 'Комплект и цена',
        placeholder: 'Какой комплект и по какой цене',
    },
    [CODES.op_xvost_price_reaction]: {
        label: 'Реакция на цену',
        placeholder: 'Как клиент отреагировал на цену',
    },
    [CODES.op_xvost_decision_process]: {
        label: 'Кто и как принимает решение',
        placeholder: 'Кто решает и как',
    },
    [CODES.op_xvost_decision_way]: {
        label: 'О чём договорились',
        placeholder: 'О чём договорились',
    },
    [CODES.op_pres_company_plan]: {
        label: 'Планы по компании',
        placeholder: 'Что планирую делать дальше',
    },
};
