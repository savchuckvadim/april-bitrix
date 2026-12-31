import { findFieldItemByCode, findPortalField, type PBXField, type PBXFieldItem } from '@workspace/pbx';
// прямым путём: баррель offer-document тянет thunk'и
import { INVOICE_DEAL_FIELD_CODE } from '../../offer-document/lib/invoice-deal-field.util';
import type { SupplyFormItem } from '../model/dto';
import type { SupplyFieldStore } from '../model/types';
import { selectValueOf } from './supply-form.util';

/**
 * Где значение поля блока «Поставка» живёт между открытиями сделки.
 *
 * На портале есть поле сделки с тем же pbx-кодом (april-garant и gsr заводят
 * sale_date, client_call_date, is_contract_done, situation_comments…) —
 * значение пишется в сделку, когда менеджер уходит с поля, и читается из неё
 * при открытии, как в блоке «Сделка и поставка». Поля нет — значение лежит в
 * черновике слепка сделки. Вариант списка, которого на портале нет, в сделку
 * не записать: он тоже живёт в черновике. Файл (договор, счёт) пишется в
 * файловое поле сделки; поля нет — файл остаётся только в открытой форме.
 */

/**
 * Поля формы, которые в сделку не пишутся, хотя поле с таким кодом там есть.
 * `invoice_number` — номер счёта: его пишет экран КП и берёт нумерация
 * счетов, строка «№ 245 от 01.12.2026» стала бы номером следующего счёта.
 */
export const SUPPLY_DEAL_RESERVED_CODES: readonly string[] = [INVOICE_DEAL_FIELD_CODE.invoiceNumber];

/** Типы полей сделки, в которые ложится поле формы. */
const DEAL_FIELD_TYPES: Readonly<Partial<Record<SupplyFormItem['type'], readonly string[]>>> = {
    date: ['date', 'datetime'],
    string: ['string'],
    text: ['string'],
    select: ['enumeration'],
    file: ['file'],
};

/** Варианты формы, у которых на портале другой код (так их сводит и init-supply бэка). */
const PORTAL_OPTION_CODE: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    invoice_result: { in_progress: 'in_work' },
};

/** Код варианта формы на портале. */
export const portalOptionCode = (itemCode: string, optionCode: string): string =>
    PORTAL_OPTION_CODE[itemCode]?.[optionCode] ?? optionCode;

/** Вариант поля сделки под вариант формы; на портале такого нет — null. */
export const portalOptionOf = (field: PBXField, itemCode: string, optionCode: string): PBXFieldItem | null =>
    findFieldItemByCode(field, portalOptionCode(itemCode, optionCode));

/** Поле сделки под поле формы; нет на портале, тип другой или код занят — null. */
export const supplyDealFieldOf = (
    fields: PBXField[] | null | undefined,
    item: SupplyFormItem,
): PBXField | null => {
    if (SUPPLY_DEAL_RESERVED_CODES.includes(item.code)) return null;
    const field = findPortalField(fields, item.code);
    return field && DEAL_FIELD_TYPES[item.type]?.includes(field.type) ? field : null;
};

/** Место хранения по полю и по выбранному сейчас варианту. */
export const supplyFieldStore = (fields: PBXField[] | null | undefined, item: SupplyFormItem): SupplyFieldStore => {
    const field = supplyDealFieldOf(fields, item);
    if (item.type === 'file') return field ? 'deal' : 'none';
    if (!field) return 'draft';
    if (item.type !== 'select') return 'deal';
    const option = selectValueOf(item);
    return !option || portalOptionOf(field, item.code, option.code) ? 'deal' : 'draft';
};

/** Поля формы по месту хранения: в сделке, в черновике и нигде (файлы без поля сделки). */
export const splitSupplyStores = (
    items: readonly SupplyFormItem[],
    fields: PBXField[] | null | undefined,
): Record<SupplyFieldStore, SupplyFormItem[]> => ({
    deal: items.filter(item => supplyFieldStore(fields, item) === 'deal'),
    draft: items.filter(item => supplyFieldStore(fields, item) === 'draft'),
    none: items.filter(item => supplyFieldStore(fields, item) === 'none'),
});
