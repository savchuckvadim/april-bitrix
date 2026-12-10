import {
    eventTagAppliesToAny,
    type EventTagDefinition,
    type EventTagPrefill,
} from './event-tags-catalog';

/** Значения поля, которые значат «нет» (булево поле Битрикса и тексты). */
const NO_VALUES: ReadonlySet<string> = new Set([
    '',
    '0',
    'n',
    'false',
    'нет',
]);

type Row = Record<string, unknown> | null;

const rawValues = (raw: unknown): string[] =>
    (Array.isArray(raw) ? raw : [raw])
        .filter(
            (value): value is string | number | boolean =>
                typeof value === 'string' ||
                typeof value === 'number' ||
                typeof value === 'boolean',
        )
        .map(value => String(value).trim());

/**
 * Поле сущности «включает» признак: с `truthy` — значение из списка (id
 * варианта, текст), без него — любое непустое, кроме «нет»-значений.
 * Многозначное поле — хватит одного значения.
 */
export const isPrefillMatched = (prefill: EventTagPrefill, row: Row): boolean => {
    if (!row) return false;
    const values = rawValues(row[prefill.field]);
    if (prefill.truthy?.length) {
        return values.some(value => prefill.truthy?.includes(value));
    }
    return values.some(value => !NO_VALUES.has(value.toLowerCase()));
};

export interface EventTagOption {
    code: string;
    title: string;
    checked: boolean;
}

export interface EventTagOptionsInput {
    catalog: readonly EventTagDefinition[];
    /** Типы события отчёта в кодах бэка (`presentation`, `xo`, …). */
    eventTypes: readonly string[];
    /** Строка компании — для предзаполнения. */
    company: Row;
    /** Ручные отметки менеджера: код → отмечен. */
    overrides: Readonly<Record<string, boolean>>;
}

/**
 * Признаки формы отчёта: каталог портала для типов этого события; отметка —
 * ручная, если менеджер трогал признак, иначе по предзаполнению из
 * компании. Чистая функция — её читают и блок формы, и сборка payload.
 */
export const buildEventTagOptions = (
    input: EventTagOptionsInput,
): EventTagOption[] =>
    input.catalog
        .filter(tag => eventTagAppliesToAny(tag, input.eventTypes))
        .map(tag => ({
            code: tag.code,
            title: tag.title,
            checked:
                input.overrides[tag.code] ??
                (tag.prefill?.entity === 'company' &&
                    isPrefillMatched(tag.prefill, input.company)),
        }));
