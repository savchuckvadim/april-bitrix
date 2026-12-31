import { ufKey, type PBXField } from '@workspace/pbx';

/**
 * Поля элемента смарта «Сервис Предложение» в форме полей сделки: ключ —
 * `UF_CRM_<bitrixId>`, как в `crm.deal.get`. Все читатели полей документов
 * работают с обоими периодами одинаково. Сам `crm.item.*` ключует поля
 * `bitrixCamelId`.
 */

const DATE_TYPES: readonly string[] = ['date', 'datetime'];

/** Невыбранный список `crm.item.get` отдаёт нулём, сделка — пустой строкой. */
const normalized = (field: PBXField, raw: unknown): unknown =>
    field.type === 'enumeration' && (raw === 0 || raw === '0') ? null : raw;

/** Элемент смарта → значения полей по ключам сделки; чужие поля элемента не берутся. */
export const serviceOfferValuesOf = (
    fields: readonly PBXField[],
    item: Record<string, unknown>,
): Record<string, unknown> =>
    Object.fromEntries(
        fields
            .filter(field => field.bitrixCamelId in item)
            .map(field => [ufKey(field), normalized(field, item[field.bitrixCamelId])]),
    );

/** Значение поля → значение для `crm.item.update`: дата уходит с временем, как её писало легаси. */
export const toServiceOfferValue = (field: PBXField, value: string | number): string | number =>
    DATE_TYPES.includes(field.type) && typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? `${value}T00:00:00`
        : value;
