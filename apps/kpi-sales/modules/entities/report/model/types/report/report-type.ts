import { BXDepartment, BXUser } from '@workspace/bx';
import { PBXDepartament, PBXFieldItem } from '@workspace/pbx';
import type {
    MergedExcludedKpiCode,
    TASKS_OVERDUE_KPI_CODE,
} from '@/modules/shared/lib/merged-actions.util';
import type { MergedOrderedKpiCode } from '@/modules/shared/lib/merged-order.util';
import type {
    KpiClientTypeSeparator,
    KpiTagSeparator,
} from '@/modules/shared/lib/kpi-breakdown-codes.util';
import type { KpiTagIndicatorCode } from '@/modules/shared/lib/kpi-tag-indicator-codes.util';

export interface IFilterResponse {
    filter: Array<FilterInnerCode>;
    department: Array<number> | null;
    dates: {
        [ReportDateType.FROM]: string | EReportDateMode;
        [ReportDateType.TO]: string | EReportDateMode;
    } | null;
}

export interface ReportDataParams {
    domain: string;
    filters: {
        dateFrom: string;
        dateTo: string;
        userIds: Array<string | number>;
        departament: BXUser[] | null;
        userFieldId: string;
        dateFieldId: string;
        actionFieldId: string;
        currentActions: DISPLAY_VALUES_FORM;
    };
}

export type FetchedFilters = {
    [key: string]: Filter;
};

export type Filter = {
    actionItem: PBXFieldItem;
    actionTypeItem: PBXFieldItem;
    innerCode: FilterInnerCode;
    name?: string;
    code: FilterCode;
};

//xz
export type ReportDetalization = {
    action: KPIAction;
    report: ReportData;
};
export type FilterCode =
    | 'xo_plan' //тип события презентация, звонок
    | 'xo_expired' // событие запланирован, совершен
    | 'xo_done' // дата события
    | 'xo_pound'
    | 'xo_act_noresult_fail'
    | 'call_plan'
    | 'call_expired'
    | 'call_done'
    | 'call_pound'
    | 'call_act_noresult_fail'
    | 'call_in_progress_plan'
    | 'call_in_progress_expired'
    | 'call_in_progress_done'
    | 'call_in_progress_pound'
    | 'call_in_progress_act_noresult_fail'
    | 'call_in_money_plan'
    | 'call_in_money_expired'
    | 'call_in_money_done'
    | 'call_in_money_pound'
    | 'call_in_money_act_noresult_fail'
    // Заявка с сайта — свои колонки «План Заявка» / «Заявка».
    | 'site_plan'
    | 'site_done'
    | 'presentation_plan'
    | 'presentation_expired'
    | 'presentation_done'
    | 'presentation_pound'
    | 'presentation_act_noresult_fail'
    | 'presentation_uniq_plan'
    | 'presentation_contact_uniq_plan'
    | 'presentation_contact_uniq_done'
    | 'presentation_uniq_expired'
    | 'presentation_uniq_done'
    | 'presentation_uniq_pound'
    | 'presentation_uniq_act_noresult_fail'
    | 'ev_offer_act_send'
    | 'ev_offer_pres_act_send'
    | 'ev_invoice_act_send'
    | 'ev_invoice_pres_act_send'
    | 'ev_contract_act_send'
    | 'ev_supply_done'
    | 'ev_success_done'
    | 'ev_fail_done';

/**
 * Коды обычных колонок отчёта — как у бэка (kpi-report-sales,
 * shared/dto/kpi.dto.ts). Порядок колонок в ответе: сводные «План» и
 * «Результативные», затем «К исполнению» (сводная и по группам — только при
 * включённой настройке портала), затем действия: звонок, заявка с сайта,
 * презентации, документы, исходы. Любая из них может быть базой подколонок.
 */
export type BaseFilterInnerCode =
    | 'result_communication_done'
    | 'result_communication_plan'
    // «К исполнению»: клиенты, запланированные на период по дате следующей
    // коммуникации. Бэк отдаёт эти колонки только при включённой настройке.
    | 'result_communication_due'
    | 'call_due'
    | 'site_due'
    | 'presentation_due'
    | 'call_plan'
    | 'call_expired'
    | 'call_done'
    | 'call_pound'
    | 'call_act_noresult_fail'
    // Звонок по решению отдельно — «в т. ч.» к «Звонку»: бэк отдаёт эти
    // колонки только при включённой настройке «Звонки по решению отдельно»,
    // в call_plan/call_done и сводных они тоже учтены.
    | 'call_in_progress_plan'
    | 'call_in_progress_done'
    // Заявка с сайта — свои колонки, входят в сводные «План» и «Результативные».
    | 'site_plan'
    | 'site_done'
    | 'presentation_plan'
    | 'presentation_expired'
    | 'presentation_done'
    | 'presentation_pound'
    | 'presentation_act_noresult_fail'
    | 'presentation_contact_uniq_plan'
    | 'presentation_contact_uniq_done'
    | 'presentation_uniq_plan'
    | 'presentation_uniq_expired'
    | 'presentation_uniq_done'
    | 'presentation_uniq_pound'
    | 'presentation_uniq_act_noresult_fail'
    | 'ev_offer_act_send'
    | 'ev_offer_pres_act_send'
    | 'ev_invoice_act_send'
    | 'ev_invoice_pres_act_send'
    | 'ev_contract_act_send'
    // Поставка: запись документного потока после конструктора.
    | 'ev_supply_done'
    | 'ev_success_done'
    | 'ev_fail_done'
    // Записи с автоматическими признаками (shared/lib/kpi-tag-indicator-codes):
    // «Взято в работу» (с разрезом `__ct__state` / `__ct__commerc`) и
    // «На решение» — в конце таблицы, только при настройках портала.
    | KpiTagIndicatorCode;

/**
 * «Просрочено (задачи)» — всегда последней колонкой, только при включённой
 * настройке портала. Базой подколонок не бывает.
 */
export type TasksOverdueInnerCode = typeof TASKS_OVERDUE_KPI_CODE;

/** Коды колонок с постоянным кодом: обычные и «Просрочено (задачи)». */
export type StaticFilterInnerCode = BaseFilterInnerCode | TasksOverdueInnerCode;

/**
 * Коды подколонок (shared/lib/kpi-breakdown-codes.util) — стоят вплотную за
 * своей базой, только при настройках портала: `<база>__tag__<признак>`
 * («в т. ч. <признак>», в т. ч. с разрезом `…__ct__<корзина>`) и
 * `<база>__ct__<корзина>` (разрез по типу клиента).
 */
export type BreakdownFilterInnerCode =
    | `${BaseFilterInnerCode}${KpiTagSeparator}${string}`
    | `${BaseFilterInnerCode}${KpiClientTypeSeparator}${string}`;

/** Коды показателей строки отчёта: постоянные и подколонки. */
export type FilterInnerCode = StaticFilterInnerCode | BreakdownFilterInnerCode;

/**
 * Сверка: коды, не входящие в объединённый отчёт (shared/lib/
 * merged-actions.util — shared типов сущности не знает), — коды показателей
 * отчёта. Чужой или устаревший код там — ошибка компиляции здесь.
 */
type MergedExcludedKpiCodesMatch = [MergedExcludedKpiCode] extends [StaticFilterInnerCode]
    ? true
    : false;
export const MERGED_EXCLUDED_KPI_CODES_MATCH: MergedExcludedKpiCodesMatch = true;

/** Та же сверка для порядка колонок объединённого отчёта (shared/lib/merged-order.util). */
type MergedOrderedKpiCodesMatch = [MergedOrderedKpiCode] extends [StaticFilterInnerCode]
    ? true
    : false;
export const MERGED_ORDERED_KPI_CODES_MATCH: MergedOrderedKpiCodesMatch = true;

export type DISPLAY_VALUES_FORM = {
    [key: string]: string;
    // 258: "Звонок запланирован"
    // 260: "Звонок отказ"
    // 262: "Звонок совершен"
    // 264: "Презентация запланирована"
    // 266: "Презентация проведена"
    // 268: "КП"
    // 270: "Счет"
    // 272: "Оплачен"
    // 274: "Поставка"
    // 276: "Сделка: Отказ"
};
export type KPIAction = {
    id: number;
    name: string;
    // shortName?: string
};
export type KPI = {
    id: number;
    action: Filter;
    count: number;
    list?: Array<KPIListItem>;
};
type KPIListItem = {
    id: number;
    crm: string;
    name: string;
    date: string;
    file: string;
    link: string;
    action: KPIAction;
};

export interface ReportData {
    id: number;
    user: BXUser;
    userName?: string;
    // callings: KPICall[]
    kpi: KPI[];
}

export interface ReportDate {
    [ReportDateType.FROM]: string;
    [ReportDateType.TO]: string;
    inProcess: boolean;
    mode: EReportDateMode;
    /** Опорная дата быстрого периода (см. ReportPeriod.anchor). */
    anchor?: string;
}
/** Период отчёта без служебных полей: режим и обе даты (yyyy-MM-dd). */
export interface ReportPeriod {
    [ReportDateType.FROM]: string;
    [ReportDateType.TO]: string;
    mode: EReportDateMode;
    /**
     * Опорная дата быстрого периода (день / неделя / месяц) yyyy-MM-dd:
     * период — тот, в который она попадает (стрелки в шапке отчёта). Нет —
     * текущий период (сегодня), даты пересчитываются при применении.
     */
    anchor?: string;
}
export enum EReportDateMode {
    TODAY = 'today',
    WEEK = 'week',
    MONTH = 'month',
    RANGE = 'range',
}
export enum ReportDateType {
    FROM = 'from',
    TO = 'to',
}

export interface FilterResponse {
    filter: FilterInnerCode[];
    department: string[] | null;
    dates: {
        [ReportDateType.FROM]: string;
        [ReportDateType.TO]: string;
    } | null;
}

export interface IDepartmentResponse {
    department: PBXDepartament;
    generalDepartment: BXDepartment[];
    childrenDepartments: BXDepartment[];
    allUsers: BXUser[];
}
