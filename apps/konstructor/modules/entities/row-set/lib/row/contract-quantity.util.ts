import type { KContract } from '../../../catalog';

/**
 * Количество строки после смены договора (правило владельца от 25.12.2026).
 * Переход на многомесячный договор (durationMonths больше 1: абонемент и
 * лицензия на полгода, год, два года) ставит количество 1: единица такого
 * договора уже покрывает весь его срок, и прежние «4 месяца» стали бы
 * четырьмя годовыми лицензиями. Переход на помесячный договор (internet,
 * proxima) и пересборка с прежним договором количество сохраняют.
 * previousContractCode null: общего договора не было (у товаров набора они
 * отличались), любой договор считается новым.
 *
 * Единственное место правила. Через него идут смена договора живой строки
 * (rebuildRowWithRefs: выбор договора, цепочки сброса от поставки, комплекта
 * и шага «Параметры»), договор набора (changeSetContract) и своё количество
 * академии «до конца комплекта» (academyRowFor). Восстановление слепка,
 * варианта, избранного и акции сюда не заходит: там количество сохранённое.
 */
export const quantityAfterContractChange = (
    quantity: number,
    previousContractCode: string | null,
    contract: Pick<KContract, 'code' | 'durationMonths'> | null | undefined,
): number =>
    contract && contract.code !== previousContractCode && contract.durationMonths > 1 ? 1 : quantity;
