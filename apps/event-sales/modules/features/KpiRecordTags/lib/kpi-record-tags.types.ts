/**
 * Контракт «Изменить признаки» (бэк event-sales, `kpi-record/tags`,
 * 21.12.2026) — ЛОКАЛЬНЫМИ типами: orval-клиент ради двух ручек не
 * перегенерирован (правило фронта: packages/** без нужды не трогать).
 * Эталон — DTO бэка `kpi-record-tags-request.dto.ts` /
 * `kpi-record-tags-response.dto.ts`.
 */

/** Из какого списка открыта запись: строка «ОП История» или запись KPI. */
export const KPI_RECORD_LIST = {
    history: 'history',
    kpi: 'kpi',
} as const;
export type KpiRecordList =
    (typeof KPI_RECORD_LIST)[keyof typeof KPI_RECORD_LIST];

/** Кем правящий приходится записи. */
export const KPI_RECORD_TAGS_ROLE = {
    self: 'self',
    head: 'head',
    superuser: 'superuser',
} as const;
export type KpiRecordTagsRole =
    (typeof KPI_RECORD_TAGS_ROLE)[keyof typeof KPI_RECORD_TAGS_ROLE];

/** Вид варианта правки: источник продажи; null — обычный признак. */
export const KPI_RECORD_TAG_OPTION_GROUP = {
    saleSource: 'sale_source',
} as const;
export type KpiRecordTagOptionGroup =
    (typeof KPI_RECORD_TAG_OPTION_GROUP)[keyof typeof KPI_RECORD_TAG_OPTION_GROUP];

/** Какую запись правят. */
export interface KpiRecordTagsTarget {
    domain: string;
    /** Владелец сессии портала: по нему сервер считает права. */
    requesterUserId: string;
    list: KpiRecordList;
    elementId: number;
}

/** Сохранение: отмеченные варианты и отметки при открытии. */
export interface KpiRecordTagsSaveRequest extends KpiRecordTagsTarget {
    tags: string[];
    expectedTags: string[];
}

export interface KpiRecordTag {
    code: string;
    title: string;
}

export interface KpiRecordTagOption extends KpiRecordTag {
    checked: boolean;
    group: KpiRecordTagOptionGroup | null;
}

export interface KpiRecordTagsOptions {
    editable: boolean;
    /** Почему нельзя — текст для человека; null — можно. */
    reason: string | null;
    role: KpiRecordTagsRole | null;
    /** До какого момента правка открыта (ISO); null — без срока. */
    editableUntil: string | null;
    kpiElementId: number | null;
    historyElementId: number | null;
    isSaleFinal: boolean;
    /**
     * Снять ПОСЛЕДНИЙ источник продажи нельзя: настройка «обязательный
     * источник» и у «Продажи» сейчас есть хотя бы один. Продажа без
     * источника — false: сохраняется и без него.
     */
    saleSourceRequired: boolean;
    options: KpiRecordTagOption[];
    autoTags: KpiRecordTag[];
    /** Прочие коды записи, недоступные правке: сохраняются как есть. */
    keptTags: string[];
}

export interface KpiRecordTagsRowResult {
    list: KpiRecordList;
    /** null — строку искали и не смогли прочитать (id не известен). */
    elementId: number | null;
    written: boolean;
    error: string | null;
}

export interface KpiRecordTagsSaveResult {
    kpiElementId: number;
    historyElementId: number | null;
    uniqElementIds: number[];
    /** Признаки записи KPI после правки (все коды). */
    tags: string[];
    rows: KpiRecordTagsRowResult[];
    storeUpdated: number;
    saleSourceDealId: number | null;
    /** Подсказка одной строкой; null — подсказки нет. */
    notice: string | null;
}
