import { kpiBreakdownBaseCode } from './kpi-breakdown-codes.util';

/**
 * Порядок показателей событий в объединённом отчёте — по воронке, как в
 * таблице клиента (alfacentr, 28.12.2026): звонки (их колонки стоят
 * первыми) → просрочки → звонки по решению, «К исполнению», заявки и
 * презентации в порядке отчёта → взято в работу → на решение → документы →
 * продажа → поставка → отказ. Порядок в отчёте событий бэк отдаёт свой: там
 * «Взято в работу» и просрочки стоят в конце, после итогов сделки.
 *
 * По КОДУ показателя; подколонки идут за своей базой. Коды — строки, потому
 * что shared не знает типов сущности отчёта; сверка — в entities/report
 * (report-type.ts), как у merged-actions.util.
 */
const MERGED_FUNNEL_STEPS = [
    ['tasks_overdue'],
    // Остальное — в порядке отчёта (MERGED_DEFAULT_STEP).
    [],
    ['taken_to_work'],
    ['sent_to_decision'],
    [
        'ev_offer_act_send',
        'ev_offer_pres_act_send',
        'ev_invoice_act_send',
        'ev_invoice_pres_act_send',
        'ev_contract_act_send',
    ],
    ['ev_success_done'],
    ['ev_supply_done'],
    ['ev_fail_done'],
] as const;

/** Шаг показателей, которых в списке нет: между просрочками и «Взято в работу». */
const MERGED_DEFAULT_STEP = 1;

export type MergedOrderedKpiCode = (typeof MERGED_FUNNEL_STEPS)[number][number];

const STEPS: readonly (readonly string[])[] = MERGED_FUNNEL_STEPS;

const STEP_OF_CODE: ReadonlyMap<string, number> = new Map(
    STEPS.flatMap((codes, step) =>
        codes.map((code): [string, number] => [code, step]),
    ),
);

const stepOf = (code: string | undefined): number =>
    code === undefined
        ? MERGED_DEFAULT_STEP
        : (STEP_OF_CODE.get(kpiBreakdownBaseCode(code)) ?? MERGED_DEFAULT_STEP);

/**
 * Показатели событий в порядке объединённого отчёта. Внутри шага порядок
 * прежний (сортировка устойчивая); входной массив не меняется.
 */
export const orderMergedKpis = <T>(
    items: readonly T[],
    codeOf: (item: T) => string | undefined,
): T[] =>
    [...items].sort((a, b) => stepOf(codeOf(a)) - stepOf(codeOf(b)));
