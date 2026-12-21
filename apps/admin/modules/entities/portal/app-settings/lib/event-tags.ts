import {
    AUTO_EVENT_TAG_CODES,
    EVENT_TAG_CODE_PATTERN,
    EVENT_TAG_SALE_TYPE,
    EVENT_TAG_ERROR,
    EVENT_TAG_LIMITS,
    EVENT_TAG_PREFILL_ENTITY,
} from '../consts/event-tags.const';
import type { PortalAppSettingValue } from '../model';
import { parseSettingList } from './setting-list';

/**
 * Каталог признаков событий (`event_tags`) ↔ строки формы в админке.
 *
 * Значение настройки — JSON-массив; форма и вкладка «JSON» правят ОДНО
 * значение, поэтому строки каждый раз выводятся из него, а правка строки
 * сразу превращается обратно в JSON.
 */

/** Предзаполнение признака по полю компании. */
export interface EventTagPrefillRow {
    /** Имя поля Битрикса (`UF_CRM_…`). */
    field: string;
    /** Значения «да»; пусто — любое непустое значение. */
    truthy: string[];
}

/** Строка формы — запись каталога. */
export interface EventTagRow {
    code: string;
    title: string;
    /** Коды типов событий; пусто — для всех. */
    types: string[];
    prefill: EventTagPrefillRow | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const stringList = (raw: unknown): string[] =>
    Array.isArray(raw)
        ? raw
              .filter(
                  (item): item is string | number =>
                      typeof item === 'string' || typeof item === 'number',
              )
              .map(item => String(item).trim())
              .filter(Boolean)
        : [];

const toPrefill = (raw: unknown): EventTagPrefillRow | null =>
    isRecord(raw) && typeof raw.field === 'string' && raw.field.trim()
        ? { field: raw.field.trim(), truthy: stringList(raw.truthy) }
        : null;

const toRow = (raw: Record<string, unknown>): EventTagRow => ({
    code: typeof raw.code === 'string' ? raw.code.trim() : '',
    title: typeof raw.title === 'string' ? raw.title : '',
    types: stringList(raw.types),
    prefill: toPrefill(raw.prefill),
});

/**
 * Значение настройки → строки формы. Пусто — пустой каталог; не JSON или
 * не массив — null (форма не может показать значение, правится в «JSON»).
 * Не-объекты и автоматические признаки в форму не попадают: их сервер всё
 * равно отбрасывает.
 */
export const parseEventTagRows = (
    value: PortalAppSettingValue,
): EventTagRow[] | null => {
    if (typeof value !== 'string' || !value.trim()) return [];
    let parsed: unknown;
    try {
        parsed = JSON.parse(value);
    } catch {
        return null;
    }
    if (!Array.isArray(parsed)) return null;
    return parsed
        .filter(isRecord)
        .map(toRow)
        .filter(row => !AUTO_EVENT_TAG_CODES.includes(row.code));
};

/** Коды уже сохранённых признаков — их код в форме только для чтения. */
export const savedEventTagCodes = (value: PortalAppSettingValue): Set<string> =>
    new Set((parseEventTagRows(value) ?? []).map(row => row.code).filter(Boolean));

/** Строки формы → значение черновика (отступ 2); пусто — null (сброс). */
export const serializeEventTagRows = (
    rows: readonly EventTagRow[],
): PortalAppSettingValue => {
    if (rows.length === 0) return null;
    const entries = rows.map(row => {
        const entry: Record<string, unknown> = {
            code: row.code,
            // Без обрезки: форма пересобирает значение на каждое нажатие,
            // и пробел между словами иначе не набирался бы. Сервер
            // обрезает название сам (parseEventTags).
            title: row.title,
            types: row.types,
        };
        if (row.prefill?.field) {
            entry.prefill = {
                entity: EVENT_TAG_PREFILL_ENTITY,
                field: row.prefill.field,
                ...(row.prefill.truthy.length
                    ? { truthy: row.prefill.truthy }
                    : {}),
            };
        }
        return entry;
    });
    return JSON.stringify(entries, null, 2);
};

const TRANSLIT: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
    и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh',
    щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/**
 * Код из названия: транслит латиницей, слова через «_», с буквы, не
 * длиннее предела. «Юрфорум» → `yurforum`, «2 этап» → `tag_2_etap`.
 */
export const eventTagCodeFromTitle = (title: string): string => {
    const latin = [...title.toLowerCase()]
        .map(char => TRANSLIT[char] ?? char)
        .join('')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    if (!latin) return '';
    const withLetter = /^[a-z]/.test(latin) ? latin : `tag_${latin}`;
    return withLetter
        .slice(0, EVENT_TAG_LIMITS.codeLength)
        .replace(/_+$/, '');
};

/**
 * Новое название строки. Код нового признака следует за названием, пока
 * его не правили руками (пуст или равен коду из прежнего названия);
 * код сохранённого признака не трогается никогда.
 */
export const withEventTagTitle = (
    row: EventTagRow,
    title: string,
    codeLocked: boolean,
): EventTagRow => {
    const followsTitle =
        !codeLocked &&
        (row.code === '' || row.code === eventTagCodeFromTitle(row.title));
    return {
        ...row,
        title,
        code: followsTitle ? eventTagCodeFromTitle(title) : row.code,
    };
};

/** Ошибка строки словами; null — строка годна. Повтор — к строке ниже. */
export const eventTagRowError = (
    rows: readonly EventTagRow[],
    index: number,
): string | null => {
    const row = rows[index];
    if (!row) return null;
    const title = row.title.trim();
    if (!title) return EVENT_TAG_ERROR.titleEmpty;
    if (title.length > EVENT_TAG_LIMITS.titleLength) return EVENT_TAG_ERROR.titleLong;
    if (!row.code) return EVENT_TAG_ERROR.codeEmpty;
    if (row.code.length > EVENT_TAG_LIMITS.codeLength) return EVENT_TAG_ERROR.codeLong;
    if (!EVENT_TAG_CODE_PATTERN.test(row.code)) return EVENT_TAG_ERROR.codePattern;
    if (AUTO_EVENT_TAG_CODES.includes(row.code)) return EVENT_TAG_ERROR.codeReserved;
    if (rows.slice(0, index).some(other => other.code === row.code)) {
        return EVENT_TAG_ERROR.codeDuplicate;
    }
    return null;
};

/** Строка сдвинута на `delta` позиций; за край — без изменений. */
export const moveEventTagRow = <T>(rows: readonly T[], index: number, delta: number): T[] => {
    const target = index + delta;
    if (target < 0 || target >= rows.length || index < 0 || index >= rows.length) {
        return [...rows];
    }
    const next = [...rows];
    const [row] = next.splice(index, 1);
    next.splice(target, 0, row as T);
    return next;
};

/** Значения «да» из текста через запятую. */
export const parseTruthyText = (text: string): string[] =>
    parseSettingList(text);

/** Вариант выбора поля компании для предзаполнения. */
export interface PrefillFieldOption {
    value: string;
    label: string;
    hint: string;
}

/**
 * Поля компании для выбора: только пользовательские (`UF_…` — других бэк
 * не примет), имя в верхнем регистре. Текущее поле, которого нет среди
 * прочитанных (ещё не загружены, удалено), остаётся вариантом с именем
 * вместо названия — иначе выбор выглядел бы пустым.
 */
export const prefillFieldOptions = (
    fields: ReadonlyArray<{ fieldName: string; title: string }>,
    current: string | null,
): PrefillFieldOption[] => {
    const options = fields
        .map(field => ({
            value: field.fieldName.trim().toUpperCase(),
            label: field.title || field.fieldName,
            hint: field.fieldName.trim().toUpperCase(),
        }))
        .filter(option => option.value.startsWith('UF_'));
    if (current && !options.some(option => option.value === current)) {
        options.unshift({ value: current, label: current, hint: '' });
    }
    return options;
};

/** Признак — источник продажи: в `types` есть `sale`. */
export const isSaleSourceRow = (row: Pick<EventTagRow, 'types'>): boolean =>
    row.types.includes(EVENT_TAG_SALE_TYPE);

/** Только источник продажи: кроме `sale` типов нет — в событиях не показывается. */
export const isSaleOnlyRow = (row: Pick<EventTagRow, 'types'>): boolean =>
    isSaleSourceRow(row) &&
    row.types.every(type => type === EVENT_TAG_SALE_TYPE);

/**
 * Поставить «Источник продажи» молча нельзя: признак «для всех событий»
 * (пустые типы) с одним `sale` стал бы только источником — нужно явно
 * выбрать события или подтвердить «только источник».
 */
export const saleSourceNeedsChoice = (row: Pick<EventTagRow, 'types'>): boolean =>
    !isSaleSourceRow(row) && row.types.length === 0;

/**
 * Отметка «Источник продажи»: добавляет `sale` в типы (в конец) или
 * убирает его; прочие типы, в том числе незнакомые, остаются как были.
 */
export const withSaleSource = (row: EventTagRow, isSource: boolean): EventTagRow => {
    const rest = row.types.filter(type => type !== EVENT_TAG_SALE_TYPE);
    return { ...row, types: isSource ? [...rest, EVENT_TAG_SALE_TYPE] : rest };
};

/** Пустая строка для «Добавить». */
export const emptyEventTagRow = (): EventTagRow => ({
    code: '',
    title: '',
    types: [],
    prefill: null,
});
