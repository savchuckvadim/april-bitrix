import { readFieldValue } from '@workspace/pbx';
// Глубокий импорт файла-констант: баррель pbx-data тянет class-энтити
// (так же делают event-sales и client-card).
import { PBX_SALES_KONSTRUCTOR_FIELD_CODES } from '@workspace/pbx-data/entities/field/type/sales/konstructor/pbx-sales-konstructor-field.type';
import type { RootState } from '@/modules/app/model/store';

/** Название поставщика, записанное в сделке (`document_provider`); нет поля или значения — null. */
export const readDealProviderName = (state: RootState): string | null => {
    const value = readFieldValue(
        state.portal.current?.bitrixDeal?.bitrixfields,
        state.app.bitrix.deal as Record<string, unknown> | null,
        PBX_SALES_KONSTRUCTOR_FIELD_CODES.document_provider,
    );
    return typeof value === 'string' ? value : null;
};
