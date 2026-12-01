import type { ContractSpecificationItem } from '../../contract-document/model/dto';

/** Код пункта спецификации с названием бесплатного Legal Tech (ContractSpecificationCodeEnum.LT_FREE бэка). */
const LT_FREE_CODE = 'specification_lt_free';

const isBlank = (value: ContractSpecificationItem['value']): boolean =>
    value === null || value === undefined || (typeof value === 'string' && !value.trim());

/**
 * Спецификация для отчёта о поставке и заявки поставки. Форма договора
 * отдаёт бесплатный LT без пакета своего веса с пустым названием, и бэк такую
 * бесплатную часть в отчёт и заявку не печатает. Пустое название заменяется
 * названием для внутренних документов (`buildContractLt(…, 'internal')`:
 * пометка «собран нестандартно»). В договор спецификация уходит как есть.
 */
export const withInternalFreeLt = (
    items: ContractSpecificationItem[],
    freePacket: string,
): ContractSpecificationItem[] =>
    freePacket
        ? items.map(item =>
              item.code === LT_FREE_CODE && isBlank(item.value) ? { ...item, value: freePacket, isActive: true } : item,
          )
        : items;
