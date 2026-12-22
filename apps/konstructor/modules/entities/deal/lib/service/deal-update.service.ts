import { Bitrix } from '@bitrix/index';

/**
 * Запись одного поля сделки в Битрикс. `fieldKey` — полный ключ поля
 * (`UF_CRM_…`, собирает `findUfKey` из @workspace/pbx): с голым bitrixId из
 * слепка портала Битрикс поле молча пропускает.
 */
export const updateDeal = async (
    dealId: number,
    fieldKey: string,
    value: string | number,
) => {
    const bitrix = Bitrix.getService();
    await bitrix.deal.update(dealId, {
        [fieldKey]: value,
    });
};
