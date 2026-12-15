/**
 * Коды подколонок KPI-отчёта — детализации обычной колонки (как у бэка:
 * portal-lib `report-view-breakdowns.const`):
 *  - `<база>__tag__<признак>` — «в т. ч. <признак>»;
 *  - `<база>__ct__<корзина>` — разрез по типу клиента (бюджет / коммерсы / прочие);
 *  - `<база>__tag__<признак>__ct__<корзина>` — разрез подколонки признака.
 * База — код обычной колонки (действие или сводная). Разделители с двойным
 * «_» не встречаются в кодах показателей и признаков, поэтому код
 * однозначно разбирается обратно. Подколонки стоят вплотную за своей базой
 * и бэк отдаёт их только при настройках портала.
 */

/** Разделители кода подколонки. */
export const KPI_BREAKDOWN_SEPARATORS = {
    tag: '__tag__',
    clientType: '__ct__',
} as const;

export type KpiTagSeparator = typeof KPI_BREAKDOWN_SEPARATORS.tag;
export type KpiClientTypeSeparator = typeof KPI_BREAKDOWN_SEPARATORS.clientType;

/**
 * Корзины типа клиента (как у бэка: portal-lib `REPORT_CLIENT_TYPE_BUCKET`):
 * бюджет, коммерсы, прочие (остальные типы и не заданный) и «тип не задан» —
 * вместо «прочих» при настройке портала «ИП, физлица, адвокаты — в
 * коммерцию». Здесь все известные корзины — для разбора кода подколонки.
 */
export const KPI_CLIENT_TYPE_BUCKETS = ['state', 'commerc', 'other', 'unset'] as const;

export type KpiClientTypeBucket = (typeof KPI_CLIENT_TYPE_BUCKETS)[number];

/** Корзины разреза по умолчанию: бюджет, коммерсы, прочие. */
export const KPI_CLIENT_TYPE_BUCKETS_DEFAULT = [
    'state',
    'commerc',
    'other',
] as const satisfies readonly KpiClientTypeBucket[];

/** Корзины при «ИП, физлица, адвокаты — в коммерцию»: бюджет, коммерсы, тип не задан. */
export const KPI_CLIENT_TYPE_BUCKETS_COMMERCE_MERGED = [
    'state',
    'commerc',
    'unset',
] as const satisfies readonly KpiClientTypeBucket[];

/** Корзины разреза по настройке портала (как `reportClientTypeBuckets` бэка). */
export const kpiClientTypeBuckets = (
    commerceMerged: boolean,
): readonly KpiClientTypeBucket[] =>
    commerceMerged ? KPI_CLIENT_TYPE_BUCKETS_COMMERCE_MERGED : KPI_CLIENT_TYPE_BUCKETS_DEFAULT;

const isClientTypeBucket = (value: string): value is KpiClientTypeBucket =>
    (KPI_CLIENT_TYPE_BUCKETS as readonly string[]).includes(value);

/** Код — подколонка (признака или типа клиента), а не самостоятельный показатель. */
export const isKpiBreakdownCode = (code: string): boolean =>
    code.includes(KPI_BREAKDOWN_SEPARATORS.tag) ||
    code.includes(KPI_BREAKDOWN_SEPARATORS.clientType);

/** Позиция первого разделителя в коде; разделителей нет — -1. */
const firstSeparatorIndex = (code: string): number => {
    const found = [
        code.indexOf(KPI_BREAKDOWN_SEPARATORS.tag),
        code.indexOf(KPI_BREAKDOWN_SEPARATORS.clientType),
    ].filter(index => index >= 0);
    return found.length ? Math.min(...found) : -1;
};

/** Код базовой колонки подколонки; у обычной колонки — сам код. */
export const kpiBreakdownBaseCode = (code: string): string => {
    const index = firstSeparatorIndex(code);
    return index < 0 ? code : code.slice(0, index);
};

/** Признак подколонки (`…__tag__<признак>[__ct__…]`); без признака — null. */
export const kpiBreakdownTagOf = (code: string): string | null => {
    const start = code.indexOf(KPI_BREAKDOWN_SEPARATORS.tag);
    if (start < 0) return null;
    const rest = code.slice(start + KPI_BREAKDOWN_SEPARATORS.tag.length);
    const end = rest.indexOf(KPI_BREAKDOWN_SEPARATORS.clientType);
    const tag = end < 0 ? rest : rest.slice(0, end);
    return tag === '' ? null : tag;
};

/** Корзина типа клиента подколонки (`…__ct__<корзина>`); без разреза или чужая — null. */
export const kpiBreakdownBucketOf = (code: string): KpiClientTypeBucket | null => {
    const start = code.lastIndexOf(KPI_BREAKDOWN_SEPARATORS.clientType);
    if (start < 0) return null;
    const bucket = code.slice(start + KPI_BREAKDOWN_SEPARATORS.clientType.length);
    return isClientTypeBucket(bucket) ? bucket : null;
};

/** Код подколонки признака у показателя: `<база>__tag__<признак>`. */
export const kpiTagColumnCode = (base: string, tag: string): string =>
    `${base}${KPI_BREAKDOWN_SEPARATORS.tag}${tag}`;

/** Код подколонки типа клиента у показателя или у подколонки признака. */
export const kpiClientTypeColumnCode = (
    base: string,
    bucket: KpiClientTypeBucket,
): string => `${base}${KPI_BREAKDOWN_SEPARATORS.clientType}${bucket}`;
