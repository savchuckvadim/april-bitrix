import { APP_DEP } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { selectIsServiceSmartMode } from './ServiceOfferSlice';
// прямым путём: баррель портала тянет thunk'и
import { getServiceOfferPbxSmartEntityId } from '../../portal/lib/portal-util';

/** Сделка ведёт два периода: отдел сервиса, на портале есть смарт «Сервис Предложение», сделка открыта. */
export const selectHasServicePeriods = (state: RootState): boolean =>
    state.app.department === APP_DEP.SERVICE &&
    Boolean(state.app.dealId) &&
    Boolean(getServiceOfferPbxSmartEntityId(state.portal.current));

/** Открыт «текущий период»: на экране комплект, с которым клиент работает сейчас. */
export const selectIsCurrentPeriod = (state: RootState): boolean =>
    selectHasServicePeriods(state) && state.serviceOffer.mode === 'deal';

/**
 * Сборка действующего комплекта уже записана в сделке, и сохранение её заменит.
 * Записей ещё нет (первое сохранение сделки) — заменять нечего. Записан только
 * следующий период — на экране его сборка, в сделку она уходит после вопроса.
 * Список записей не загружен или не прочитался — считается, что комплект есть:
 * лишний вопрос дешевле молча заменённой сборки.
 */
export const selectIsRunningComplect = (state: RootState): boolean => {
    const { status, hasDealSnapshot, hasSmartSnapshot } = state.serviceOffer;
    return selectIsCurrentPeriod(state) && (status !== 'ready' || hasDealSnapshot || hasSmartSnapshot);
};

/** Следующий период открыт, но его элемента смарта ещё нет: создаст первое сохранение сделки. */
export const selectIsNextPeriodUnsaved = (state: RootState): boolean =>
    selectIsServiceSmartMode(state) && !state.serviceOffer.smartId;

/** У следующего периода может быть своя сборка, записанная или начатая в этой сессии: она заменит на экране текущую. */
export const selectHasNextPeriodBuild = ({ serviceOffer }: RootState): boolean =>
    serviceOffer.status !== 'ready' || serviceOffer.hasSmartSnapshot || Boolean(serviceOffer.parked.smart);
