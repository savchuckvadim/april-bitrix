import { APP_DEP } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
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
 * Записи ещё нет (первое сохранение сделки) — заменять нечего.
 */
export const selectIsRunningComplect = (state: RootState): boolean =>
    selectIsCurrentPeriod(state) && state.serviceOffer.hasDealSnapshot;
