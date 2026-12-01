import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
// прямые пути, мимо баррелей: слушатель живёт в оболочке и не должен тянуть за собой UI сущностей
import {
    selectCurrentInn,
    selectCurrentRequisiteInn,
} from '@/modules/entities/client-inn/model/selectors';
import { nextRecipientInn } from '@/modules/entities/offer-document/lib/recipient-inn.util';
import { offerDocumentActions } from '@/modules/entities/offer-document/model/OfferDocumentSlice';
import type { AppDispatch, RootState } from '../store';

/** Каким должен стать ИНН в «Кому» после действия; null — менять нечего. */
const planRecipientInn = (current: RootState, previous: RootState): string | null =>
    current.offerDocument.initialized
        ? nextRecipientInn({
              recipientInn: current.offerDocument.recipient.inn,
              requisiteInn: selectCurrentRequisiteInn(current),
              currentInn: selectCurrentInn(current) ?? null,
              previousInn: selectCurrentInn(previous) ?? null,
              previousRequisiteInn: selectCurrentRequisiteInn(previous),
              manual: current.offerDocument.recipientInnManual,
          })
        : null;

/**
 * ИНН в «Кому» на экране КП идёт за текущим ИНН клиента: выбрали или сохранили
 * реквизит — в КП и счёт уходит его ИНН; сменили тип клиента на тот, где
 * реквизитов нет, — ИНН прежнего реквизита из поля уходит. ИНН, который
 * менеджер заменил сам, держится, пока реквизит тот же. До первого входа на
 * экран КП делать нечего: поле заполняет `initOfferDocument`.
 */
export function setupRecipientInnListener(listenerMiddleware: ListenerMiddlewareInstance) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        predicate: (_action, current, previous) => planRecipientInn(current, previous) !== null,
        effect: (_action, listenerApi) => {
            const value = planRecipientInn(listenerApi.getState(), listenerApi.getOriginalState());
            if (value === null) return;
            listenerApi.dispatch(offerDocumentActions.syncRecipientInn(value));
        },
    });
}
