import { Bitrix } from '@bitrix/index';

/** Элемент смарта «Сервис Предложение» — предложение на следующий период. */
export interface ServiceOfferItemRef {
    entityTypeId: number;
    smartId: number;
}

/** Элемент удалили в Битриксе: повторять чтение незачем, период нужно начать заново. */
export class ServiceOfferItemMissingError extends Error {
    constructor() {
        super('элемент следующего периода удалён в Битриксе');
    }
}

const isMissing = (error: unknown): boolean =>
    error instanceof Error && /not found|не найден/i.test(error.message);

/** Элемент целиком (crm.item.get); его нет — ServiceOfferItemMissingError. */
export const readServiceOfferItem = async ({
    entityTypeId,
    smartId,
}: ServiceOfferItemRef): Promise<Record<string, unknown>> => {
    try {
        const response = await Bitrix.getService().item.get(smartId, String(entityTypeId));
        if (!response?.item) throw new Error('Битрикс не отдал элемент следующего периода');
        return response.item;
    } catch (error) {
        throw isMissing(error) ? new ServiceOfferItemMissingError() : error;
    }
};

/** Запись полей элемента (crm.item.update); ключи — `bitrixCamelId`. */
export const updateServiceOfferItem = async (
    { entityTypeId, smartId }: ServiceOfferItemRef,
    data: Record<string, unknown>,
): Promise<void> => {
    await Bitrix.getService().item.update(smartId, String(entityTypeId), data);
};
