/**
 * Каталог признаков событий портала (настройка `event_tags`) — разбор JSON
 * из админки. Зеркало бэкового `parseEventTags`
 * (back/libs/portal-lib/store/app-settings/lib/event-tags.const.ts): те же
 * правила, иначе форма предлагала бы признак, который сервер отбросит.
 *
 * Автоматические признаки («Взят в работу», «На решение») ставит сервер — в каталоге
 * портала их нет, в форме они не показываются.
 */

/** Коды признаков, которые ставит только сервер. */
const AUTO_EVENT_TAG_CODES: readonly string[] = ['taken_to_work', 'sent_to_decision'];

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

/** Признак действует хотя бы для одного из типов события отчёта. */
export const eventTagAppliesToAny = (
    tag: EventTagDefinition,
    eventTypes: readonly string[],
): boolean =>
    tag.types.length === 0 || eventTypes.some(type => tag.types.includes(type));
