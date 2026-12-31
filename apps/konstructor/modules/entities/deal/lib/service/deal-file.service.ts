import { Bitrix, type IBXDeal } from '@bitrix/index';

/** Файл для записи в поле сделки: имя и содержимое base64 без префикса data-url. */
export interface DealFileContent {
    filename: string;
    base64: string;
}

/** В IBXDeal описаны только скалярные значения, файловое поле пишется объектом. */
const fileField = (fieldKey: string, value: object): Partial<IBXDeal> =>
    ({ [fieldKey]: value }) as unknown as Partial<IBXDeal>;

/**
 * Файл → поле сделки, прежний файл поля заменяется. Формат `fileData` тот же,
 * которым договор и счёт кладёт в сделку процесс поставки на бэке. На неверный
 * формат Битрикс ошибкой не отвечает: вызывающий перечитывает сделку.
 */
export const writeDealFile = async (dealId: number, fieldKey: string, file: DealFileContent): Promise<void> => {
    await Bitrix.getService().deal.update(dealId, fileField(fieldKey, { fileData: [file.filename, file.base64] }));
};

/** Файл поля сделки убирается по его id. */
export const removeDealFile = async (dealId: number, fieldKey: string, fileId: number): Promise<void> => {
    await Bitrix.getService().deal.update(dealId, fileField(fieldKey, { id: fileId, remove: 'Y' }));
};
