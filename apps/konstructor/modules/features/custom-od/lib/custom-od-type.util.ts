import type { KSupply, SupplyKind } from '@/modules/entities/catalog';

/**
 * Вид X-ОД при открытии ввода: вид текущей поставки, если он есть среди
 * доступных товару, иначе первый доступный. Список поставок товара в наборе
 * уже ограничен видом ведущего товара (suppliesInSet), и X-ОД не должен
 * обходить общий вид доступа.
 */
export const initialCustomType = (current: KSupply | null, availableTypes: SupplyKind[]): SupplyKind =>
    current && availableTypes.includes(current.type) ? current.type : (availableTypes[0] ?? 'internet');
