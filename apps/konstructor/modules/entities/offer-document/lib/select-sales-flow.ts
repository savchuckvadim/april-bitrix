import { salesFlowFields } from '@/modules/app/lib/sales-flow.util';
import type { RootState } from '@/modules/app/model/store';
// прямым путём: баррель сервисного периода тянет слепок
import { selectIsServiceSmartMode } from '../../service-offer/model/ServiceOfferSlice';
import type { OfferSalesFlowFields } from '../model/types';
import { presentationRequestFields } from './presentation-choice.util';

/**
 * Поля запроса КП (Word и PDF) и счёта вне содержания документа: `salesFlow` по
 * отделу, `presentation` с выбранной презентацией и `isNextPeriod` у документов
 * следующего периода отдела сервиса. Только запрос формирования получает
 * их: у превью их нет, и ключ превью от них не меняется.
 */
export const selectOfferSalesFlowFields = (state: RootState): OfferSalesFlowFields => ({
    ...salesFlowFields(state.app.department),
    ...presentationRequestFields(state.offerDocument.presentation),
    ...(selectIsServiceSmartMode(state) ? { isNextPeriod: true as const } : {}),
});
