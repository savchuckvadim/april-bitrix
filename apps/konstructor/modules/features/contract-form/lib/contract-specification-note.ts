import type { RootState } from '@/modules/app/model/store';
import { isPrintedByGarant } from '@/modules/entities/contract-document';
import type { RowSet } from '@/modules/entities/row-set';

/** Подпись карточки «Спецификация», когда сборка одна. */
export const SPECIFICATION_DESCRIPTION =
    'Приложение к договору: наполнение, поставка, сроки. Серые строки собирает бэк.';

/** Блоки Гарантов бэк собирает из их комплектов: правка общей строки туда не попадёт. */
export const PRINTED_BY_GARANT_NOTE =
    'В наборе несколько Гарантов, договор печатает каждый отдельным блоком. Название, наполнение, сервисы ' +
    'и поставка берутся из комплекта Гаранта: правки этих строк здесь в договор не попадут.';

/** Пояснение над спецификацией договора; null — все правки попадут в договор. */
export const contractSpecificationNote = (state: RootState, general: RowSet): string | null =>
    isPrintedByGarant(state, general) ? PRINTED_BY_GARANT_NOTE : null;
