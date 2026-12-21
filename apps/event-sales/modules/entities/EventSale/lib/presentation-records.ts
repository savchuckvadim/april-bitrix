import { toListItemPage } from '@workspace/bitrix';
import type { HistoryListRef } from '@/modules/entities/EVHistory/lib/history-list';
import { mapHistoryElement } from '@/modules/entities/EVHistory/lib/map-history-item';

/**
 * Записи «Презентация состоялась» клиента из «ОП История» — для предвыбора
 * источников продажи (решение владельца 21.12.2026): признак с двумя
 * ролями («Юрфорум»), отмеченный на проведённой презентации, при продаже
 * сам встаёт источником. Читается ОДНОЙ командой в пачке со сделками
 * презентаций (EventSaleThunk), а не полной историей клиента.
 */

/** Коды пунктов «ОП История»: тип «Презентация» и действие «Состоялся». */
const PRESENTATION_TYPE_CODE = 'presentation';
const DONE_ACTION_CODE = 'done';

/** Запись «Презентация состоялась»: привязки и признаки — больше не нужно. */
export interface PresentationDoneRecord {
    id: number;
    /** Привязки записи: `CO_431`, `D_5512` (основная и сделка презентации). */
    bindings: string[];
    /** Коды признаков события записи. */
    tags: string[];
}

/** Состояние чтения: error — прочитать не удалось, предвыбора нет. */
export type PresentationRecordsStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Параметры `lists.element.get` для одной команды пачки. */
export interface PresentationHistoryParams {
    IBLOCK_ID: string;
    select: string[];
    filter: Record<string, string | number>;
    ELEMENT_ORDER: { readonly ID: 'DESC' };
    start: number;
}

/** Привязка, по которой читаем: компания, без неё — сделка встройки. */
export const presentationHistoryBinding = (input: {
    companyId: number | null;
    dealId: number | null;
}): string | null => {
    if (input.companyId) return `CO_${input.companyId}`;
    if (input.dealId) return `D_${input.dealId}`;
    return null;
};

const itemBitrixId = (
    items: ReadonlyArray<{ code: string; bitrixId: number | string }>,
    code: string,
): number | null => {
    const id = Number(items.find(item => item.code === code)?.bitrixId);
    return Number.isFinite(id) && id > 0 ? id : null;
};

/**
 * Команда чтения: «=crm» по привязке, тип — презентация, действие —
 * состоялся (bitrixId пунктов из слепка), select — ID, дата, crm, признаки;
 * одна страница, свежие первыми. Чего-то из этого на портале нет — null:
 * предвыбор не нужен, лишней команды не будет.
 */
export const buildPresentationHistoryParams = (
    ref: HistoryListRef | null,
    binding: string | null,
): PresentationHistoryParams | null => {
    if (!ref || !binding) return null;
    const { crm, tags, eventType, eventAction, eventDate } = ref.properties;
    if (!crm || !tags || !eventType || !eventAction) return null;
    const typeId = itemBitrixId(eventType.items, PRESENTATION_TYPE_CODE);
    const actionId = itemBitrixId(eventAction.items, DONE_ACTION_CODE);
    if (typeId === null || actionId === null) return null;
    return {
        IBLOCK_ID: String(ref.iblockId),
        select: ['ID', ...(eventDate ? [eventDate.key] : []), crm.key, tags.key],
        filter: {
            // Строго «=»: без него Битрикс ищет подстроку перебором списка.
            [`=${crm.key}`]: binding,
            [`=${eventType.key}`]: typeId,
            [`=${eventAction.key}`]: actionId,
        },
        ELEMENT_ORDER: { ID: 'DESC' },
        start: 0,
    };
};

/**
 * Ответ команды → записи. Не список (команда упала в пачке) — null:
 * предвыбора нет, а не «презентаций без признаков».
 */
export const parsePresentationRecords = (
    raw: unknown,
    ref: HistoryListRef,
): PresentationDoneRecord[] | null => {
    const isPage =
        Array.isArray(raw) ||
        (typeof raw === 'object' &&
            raw !== null &&
            Array.isArray((raw as { result?: unknown }).result));
    if (!isPage) return null;
    return toListItemPage(raw, 0)
        .elements.map(element => mapHistoryElement(element, ref))
        .filter(record => record.id > 0)
        .map(record => ({
            id: record.id,
            bindings: record.bindings,
            tags: record.tags,
        }));
};
