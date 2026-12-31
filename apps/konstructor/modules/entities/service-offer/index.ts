export * from './model/types';
export {
    selectIsServiceSmartMode,
    selectServiceOffer,
    selectServicePeriod,
    selectServiceSmartId,
    selectServiceTarget,
    serviceOfferActions,
    serviceOfferReducer,
    type ServiceOfferState,
} from './model/ServiceOfferSlice';
export { selectHasServicePeriods, selectIsCurrentPeriod, selectIsRunningComplect } from './model/period.selectors';
export { initServiceOffer, setServicePeriod } from './model/ServiceOfferThunk';
export { buildServiceOfferTitle } from './lib/service-offer-title.util';
