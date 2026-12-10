import { PBX_SALES_EVENT_FIELD_CODES } from '@workspace/event-sales-flow';

const CODES = PBX_SALES_EVENT_FIELD_CODES;

/**
 * Высота текстовых полей отчёта о презентации — в СТРОКАХ.
 *
 * С 10.12.2026 (компактная форма) поле начинается с ОДНОЙ строки и растёт
 * по содержимому (`field-sizing: content` самого Textarea), выше потолка —
 * прокрутка внутри поля; тянуть мышью нельзя. «О чём договорились» —
 * минимум две строки: это главный итог встречи.
 */
export const REPORT_FIELD_ROWS = {
    /** Стартовая высота пустого поля. */
    min: 1,
    /** Потолок роста по мере ввода; дальше — прокрутка внутри поля. */
    max: 12,
} as const;

/**
 * Место под рамку и подсветку незаполненного поля по краю формы: кольцо
 * `aria-invalid` у поля (3px) рисуется СНАРУЖИ, и родитель с прокруткой
 * (середина окна «Осталось заполнить» — `overflow-x-hidden overflow-y-auto`)
 * срезал его у правого и нижнего края (10.12.2026). Отступ ровно на кольцо —
 * одинаковый в форме и в окне.
 */
export const REPORT_RING_ROOM_CLASS = 'p-[3px]';

/** Пункты со своей стартовой высотой (в строках). */
export const REPORT_FIELD_START_ROWS: Readonly<Record<string, number>> = {
    [CODES.op_xvost_decision_way]: 2,
};

/**
 * Места верхних блоков, которые не пункты отчёта, а поля клиента:
 * «Конкуренты» (выбор) и их сроки (оплачено до, договор до).
 */
export const REPORT_SLOT = {
    concurents: 'concurents',
    concurentDates: 'concurentDates',
} as const;

export type ReportSlotKey = (typeof REPORT_SLOT)[keyof typeof REPORT_SLOT];

/** Ячейка верхнего блока: код пункта отчёта или поле клиента. */
export type ReportTopCell = string;

/**
 * Компактная форма (решение владельца 10.12.2026) — сверху два ЗЕРКАЛЬНЫХ
 * блока, строки друг напротив друга:
 *
 *     Собеседник                   | Конкуренты
 *     Желание работать с Гарантом  | Сколько платят
 *     Плановая дата покупки        | Оплачено до · Договор до
 *
 * На узкой колонке — сначала левый блок, потом правый.
 */
export const REPORT_TOP_ROWS: ReadonlyArray<{
    left: ReportTopCell;
    right: ReportTopCell;
}> = [
    { left: CODES.op_pres_interlocutor_post, right: REPORT_SLOT.concurents },
    { left: CODES.op_xvost_desire, right: CODES.op_5k_competitor },
    {
        left: CODES.op_sale_date_prognoz,
        right: REPORT_SLOT.concurentDates,
    },
];

/**
 * Ниже верхних блоков — обязательные пункты рядами: в ряду из двух — две
 * колонки, одиночный — на всю ширину («О чём договорились» — всегда).
 * Необязательные пункты вне верхних блоков (планы по компании) свёрнуты
 * под «Ещё» вместе с комментарием.
 */
export const REPORT_MAIN_ROWS: ReadonlyArray<readonly string[]> = [
    [CODES.op_xvost_offered, CODES.op_xvost_price_reaction],
    [CODES.op_xvost_decision_process],
    [CODES.op_xvost_decision_way],
];
