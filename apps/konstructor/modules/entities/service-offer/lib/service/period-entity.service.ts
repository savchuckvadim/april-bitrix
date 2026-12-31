import { ufKey, type PBXField } from '@workspace/pbx';
// прямыми путями: баррель сделки тянет хуки, а модуль берут слушатели оболочки
import { removeDealFile, writeDealFile, type DealFileContent } from '../../../deal/lib/service/deal-file.service';
import { readDeal } from '../../../deal/lib/service/deal-read.service';
import type { PeriodPlace } from '../../model/types';
import { serviceOfferValuesOf } from '../service-offer-values.util';
import { readServiceOfferItem, updateServiceOfferItem } from './service-offer-item.service';

/** Свежие значения полей периода из Битрикса, ключ — `UF_CRM_…`; не прочитались — null. */
export const readPeriodEntity = async (
    place: PeriodPlace,
    fields: readonly PBXField[],
): Promise<Record<string, unknown> | null> => {
    if (place.kind === 'deal') return (await readDeal(place.dealId)) as Record<string, unknown> | null;
    try {
        return serviceOfferValuesOf(fields, await readServiceOfferItem(place));
    } catch (error) {
        console.warn(`service-offer: элемент ${place.smartId} не прочитался`, error);
        return null;
    }
};

/** Файл → поле периода, прежний файл поля заменяется. */
export const writePeriodFile = async (place: PeriodPlace, field: PBXField, file: DealFileContent): Promise<void> => {
    if (place.kind === 'deal') return writeDealFile(place.dealId, ufKey(field), file);
    await updateServiceOfferItem(place, { [field.bitrixCamelId]: [file.filename, file.base64] });
};

/** Файл поля периода убирается: в сделке по id файла, в смарте пустым значением. */
export const removePeriodFile = async (place: PeriodPlace, field: PBXField, fileId: number): Promise<void> => {
    if (place.kind === 'deal') return removeDealFile(place.dealId, ufKey(field), fileId);
    await updateServiceOfferItem(place, { [field.bitrixCamelId]: '' });
};
