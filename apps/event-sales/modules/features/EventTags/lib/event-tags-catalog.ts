/**
 * Каталог признаков событий портала (настройка `event_tags`) — разбор JSON
 * из админки. Зеркало бэкового `parseEventTags`
 * (back/libs/portal-lib/store/app-settings/lib/event-tags.const.ts): те же
 * правила, иначе форма предлагала бы признак, который сервер отбросит.
 *
 * Автоматические признаки («Взят в работу», «На решение») ставит сервер — в каталоге
 * портала их нет, в форме они не показываются.
 */

/**
 * Признаки, которые ставит только сервер, с названиями (зеркало
 * AUTO_EVENT_TAGS бэка): в форме их нет, в строке истории — подписью.
 */
export const AUTO_EVENT_TAG_TITLES: Readonly<Record<string, string>> = {
    taken_to_work: 'Взят в работу',
    sent_to_decision: 'На решение',
};

/** Коды признаков, которые ставит только сервер. */
const AUTO_EVENT_TAG_CODES: readonly string[] = Object.keys(AUTO_EVENT_TAG_TITLES);

/** Сущности, из полей которых признак предзаполняется. */
const EVENT_TAG_PREFILL_ENTITIES = ['company'] as const;
export type EventTagPrefillEntity = (typeof EVENT_TAG_PREFILL_ENTITIES)[number];

export interface EventTagPrefill {
    entity: EventTagPrefillEntity;
    /** Имя поля Битрикса (`UF_CRM_…`). */
    field: string;
    /** Значения поля, при которых признак отмечается; пусто — любое «да». */
    truthy?: string[];
}

export interface EventTagDefinition {
    code: string;
    title: string;
    /** Коды типов событий отчёта; пусто — для всех. */
    types: string[];
    prefill?: EventTagPrefill;
}

export const EVENT_TAG_LIMITS = {
    entries: 30,
    codeLength: 40,
    titleLength: 60,
} as const;

/**
 * Код признака: с буквы, строчная латиница и цифры, слова через одиночный
 * «_» (без «__» и «_» на конце) — как EVENT_TAG_CODE_PATTERN бэка и пакета:
 * такие коды отчёт KPI отбрасывает, форма их не предлагает.
 */
const EVENT_TAG_CODE_PATTERN = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;
const EVENT_TYPE_CODE_PATTERN = /^[A-Za-z]+$/;
const UF_FIELD_PATTERN = /^UF_[A-Z0-9_]+$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const toStringList = (raw: unknown, pattern?: RegExp): string[] =>
    Array.isArray(raw)
        ? [
              ...new Set(
                  raw
                      .filter((item): item is string | number =>
                          ['string', 'number'].includes(typeof item),
                      )
                      .map(item => String(item).trim())
                      .filter(item => item && (!pattern || pattern.test(item))),
              ),
          ]
        : [];

const parsePrefill = (raw: unknown): EventTagPrefill | undefined => {
    if (!isRecord(raw)) return undefined;
    const entity = EVENT_TAG_PREFILL_ENTITIES.find(item => item === raw.entity);
    const field = typeof raw.field === 'string' ? raw.field.trim() : '';
    if (!entity || !UF_FIELD_PATTERN.test(field)) return undefined;
    const truthy = toStringList(raw.truthy);
    return truthy.length ? { entity, field, truthy } : { entity, field };
};

const parseDefinition = (raw: unknown): EventTagDefinition | null => {
    if (!isRecord(raw)) return null;
    const code = typeof raw.code === 'string' ? raw.code.trim() : '';
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (
        !EVENT_TAG_CODE_PATTERN.test(code) ||
        code.length > EVENT_TAG_LIMITS.codeLength ||
        AUTO_EVENT_TAG_CODES.includes(code) ||
        !title ||
        title.length > EVENT_TAG_LIMITS.titleLength
    ) {
        return null;
    }
    const prefill = parsePrefill(raw.prefill);
    const types = toStringList(raw.types, EVENT_TYPE_CODE_PATTERN);
    return prefill ? { code, title, types, prefill } : { code, title, types };
};

/**
 * Каталог из значения настройки: битый JSON — пустой каталог, негодные
 * записи, повторы кода и автоматические коды отбрасываются.
 */
export const parseEventTags = (raw: unknown): EventTagDefinition[] => {
    let value: unknown = raw;
    if (typeof raw === 'string') {
        if (!raw.trim()) return [];
        try {
            value = JSON.parse(raw);
        } catch {
            return [];
        }
    }
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    const out: EventTagDefinition[] = [];
    for (const item of value) {
        const tag = parseDefinition(item);
        if (!tag || seen.has(tag.code)) continue;
        seen.add(tag.code);
        out.push(tag);
        if (out.length >= EVENT_TAG_LIMITS.entries) break;
    }
    return out;
};

/**
 * Признак действует хотя бы для одного из типов события отчёта. Псевдотип
 * `sale` ни с одним типом события не совпадает, поэтому «чистый» источник
 * продажи (`types: ['sale']`) чипом признака не показывается никогда.
 */
export const eventTagAppliesToAny = (
    tag: EventTagDefinition,
    eventTypes: readonly string[],
): boolean =>
    tag.types.length === 0 || eventTypes.some(type => tag.types.includes(type));

/**
 * Псевдотип «продажа» (21.12.2026): запись каталога с ним в `types` —
 * источник продажи. Зеркало EVENT_TAG_SALE_TYPE бэка и пакета.
 */
export const EVENT_TAG_SALE_TYPE = 'sale' as const;

/** Источник продажи: в `types` есть {@link EVENT_TAG_SALE_TYPE}. */
export const isSaleSourceTag = (tag: EventTagDefinition): boolean =>
    tag.types.includes(EVENT_TAG_SALE_TYPE);

/**
 * Признак события (чип в «Признаках»): `types` пусты или в них есть
 * настоящий тип события, кроме `sale`. Источник с двумя ролями («Юрфорум»:
 * `presentation` и `sale`) — и признак, и источник.
 */
export const isEventSignTag = (tag: EventTagDefinition): boolean =>
    tag.types.length === 0 ||
    tag.types.some(type => type !== EVENT_TAG_SALE_TYPE);

/** Источники продажи каталога — в порядке настройки. */
export const saleSourceTags = (
    catalog: readonly EventTagDefinition[],
): EventTagDefinition[] => catalog.filter(isSaleSourceTag);

/**
 * Названия признаков записи: из каталога портала и автоматических; код,
 * которого нет ни там ни там (признак удалили из каталога), не показывается
 * — коды людям не показываем.
 */
export const eventTagTitlesOf = (
    catalog: readonly EventTagDefinition[],
    codes: readonly string[],
): string[] => {
    const titles = new Map(catalog.map(tag => [tag.code, tag.title]));
    return codes
        .map(code => titles.get(code) ?? AUTO_EVENT_TAG_TITLES[code])
        .filter((title): title is string => Boolean(title));
};
