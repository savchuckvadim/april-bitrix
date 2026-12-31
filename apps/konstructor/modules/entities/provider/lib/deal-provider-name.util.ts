// Глубокий импорт файла-констант: баррель pbx-data тянет class-энтити
// (так же делают event-sales и client-card).
import { PBX_SALES_KONSTRUCTOR_FIELD_CODES } from '@workspace/pbx-data/entities/field/type/sales/konstructor/pbx-sales-konstructor-field.type';
import type { RootState } from '@/modules/app/model/store';
// прямым путём: баррель сервисного периода тянет thunk'и поставщика
import { selectPeriodFieldValue } from '../../service-offer/model/period-fields.selectors';

/**
 * Название поставщика, записанное в сделке (`document_provider`), а в следующем
 * периоде отдела сервиса — в его смарте; нет поля или значения — null.
 */
export const readDealProviderName = (state: RootState): string | null => {
    const value = selectPeriodFieldValue(state, PBX_SALES_KONSTRUCTOR_FIELD_CODES.document_provider);
    return typeof value === 'string' ? value : null;
};
