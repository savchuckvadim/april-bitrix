import { findPortalField, type PBXField } from '@workspace/pbx';
// прямым путём: баррель offer-document тянет thunk'и
import { INVOICE_DEAL_FIELD_CODE } from '../../offer-document/lib/invoice-deal-field.util';
import type { SupplyFormItem } from '../model/dto';
import type { SupplyFieldStore } from '../model/types';

/**
 * Где значение поля блока «Поставка» живёт между открытиями сделки.
 *
 * На портале есть поле сделки с тем же pbx-кодом (april-garant и gsr заводят
 * sale_date, client_call_date, is_contract_done, situation_comments…) —
 * значение пишется в сделку, когда менеджер уходит с поля, и читается из неё
 * при открытии, как в блоке «Сделка и поставка». Поля нет — значение лежит в
 * черновике слепка сделки. Файлы не хранятся: в сделку их кладёт процесс
 * поставки.
 */

/**
 * Поля формы, которые в сделку не пишутся, хотя поле с таким кодом там есть.
 * `invoice_number` — номер счёта: его пишет экран КП и берёт нумерация
 * счетов, строка «№ 245 от 01.12.2026» стала бы номером следующего счёта.
 */
export const SUPPLY_DEAL_RESERVED_CODES: readonly string[] = [INVOICE_DEAL_FIELD_CODE.invoiceNumber];

/** Типы полей сделки, в которые ложится поле формы; файла среди них нет. */
const DEAL_FIELD_TYPES: Readonly<Partial<Record<SupplyFormItem['type'], readonly string[]>>> = {
    date: ['date', 'datetime'],
    string: ['string'],
    text: ['string'],
    select: ['enumeration'],
};

/** Поле сделки под поле формы; нет на портале, тип другой или код занят — null. */
export const supplyDealFieldOf = (
    fields: PBXField[] | null | undefined,
    item: SupplyFormItem,
): PBXField | null => {
    if (SUPPLY_DEAL_RESERVED_CODES.includes(item.code)) return null;
    const field = findPortalField(fields, item.code);
    return field && DEAL_FIELD_TYPES[item.type]?.includes(field.type) ? field : null;
};

export const supplyFieldStore = (fields: PBXField[] | null | undefined, item: SupplyFormItem): SupplyFieldStore => {
    if (item.type === 'file') return 'none';
    return supplyDealFieldOf(fields, item) ? 'deal' : 'draft';
};

/** Поля формы по месту хранения: в сделке и в черновике (файлы не входят никуда). */
export const splitSupplyStores = (
    items: readonly SupplyFormItem[],
    fields: PBXField[] | null | undefined,
): { deal: SupplyFormItem[]; draft: SupplyFormItem[] } => ({
    deal: items.filter(item => supplyFieldStore(fields, item) === 'deal'),
    draft: items.filter(item => supplyFieldStore(fields, item) === 'draft'),
});
