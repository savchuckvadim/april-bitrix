import {
    isKpiBreakdownCode,
    kpiBreakdownBaseCode,
    kpiClientTypeColumnCode,
    type KpiClientTypeBucket,
} from './kpi-breakdown-codes.util';

/**
 * Колонки автоматических признаков KPI-отчёта (как у бэка: portal-lib
 * `REPORT_TAG_INDICATOR_CODE`): «Взято в работу» (всего и разрез бюджет /
 * коммерсы — `taken_to_work__ct__state`, `taken_to_work__ct__commerc`) и
 * «На решение». Бэк отдаёт их в конце таблицы событий только при
 * настройках портала. Это детализация, как подколонки признаков: в
 * рейтингах и сводных графиках их нет, в объединённом отчёте и Excel — есть.
 */
export const KPI_TAG_INDICATOR_CODE = {
    takenToWork: 'taken_to_work',
    sentToDecision: 'sent_to_decision',
} as const;

export type KpiTagIndicatorCode =
    (typeof KPI_TAG_INDICATOR_CODE)[keyof typeof KPI_TAG_INDICATOR_CODE];

export const KPI_TAG_INDICATOR_CODES: readonly KpiTagIndicatorCode[] = Object.values(
    KPI_TAG_INDICATOR_CODE,
);

/** Корзины разреза «Взято в работу»: бюджет и коммерсы (без «прочих»). */
export const KPI_TAKEN_TO_WORK_BUCKETS = [
    'state',
    'commerc',
] as const satisfies readonly KpiClientTypeBucket[];

/**
 * Типы клиента, которые можно считать коммерцией в «Взято в работу» (коды
 * «Тип Клиента»; по умолчанию — все четыре). Названия — для формы настроек.
 */
export const KPI_COMMERCE_CLIENT_TYPES = [
    { code: 'commerc', name: 'Коммерческие' },
    { code: 'ip', name: 'ИП' },
    { code: 'fiz', name: 'Физлица' },
    { code: 'layer', name: 'Адвокаты' },
] as const;

export type KpiCommerceClientTypeCode = (typeof KPI_COMMERCE_CLIENT_TYPES)[number]['code'];

/** Все типы коммерции — умолчание настройки портала. */
export const KPI_COMMERCE_CLIENT_TYPE_CODES: readonly string[] = KPI_COMMERCE_CLIENT_TYPES.map(
    type => type.code,
);

const isTagIndicatorBase = (code: string): boolean =>
    (KPI_TAG_INDICATOR_CODES as readonly string[]).includes(code);

/** Колонка автоматического признака: «всего» или корзина её разреза. */
export const isKpiTagIndicatorCode = (code: string): boolean =>
    isTagIndicatorBase(kpiBreakdownBaseCode(code));

/**
 * Детализация отчёта — подколонка признака или типа клиента либо колонка
 * автоматического признака: в рейтингах и сводных графиках её нет.
 */
export const isKpiDetailCode = (code: string): boolean =>
    isKpiBreakdownCode(code) || isKpiTagIndicatorCode(code);

/** Коды всех колонок признака: «Взято в работу» — с корзинами, «На решение» — одна. */
export const kpiTagIndicatorColumnCodes = (code: KpiTagIndicatorCode): string[] =>
    code === KPI_TAG_INDICATOR_CODE.takenToWork
        ? [code, ...KPI_TAKEN_TO_WORK_BUCKETS.map(bucket => kpiClientTypeColumnCode(code, bucket))]
        : [code];
