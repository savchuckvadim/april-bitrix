export type { Provider, ProviderRq } from './model/dto';
export {
    documentProviderReducer,
    documentProviderSlice,
    documentProvidertAC,
    type DocumentProviderState,
    type DocumentProviderStatus,
} from './model/DocumentProviderSlice';
export {
    applyDealProvider,
    initProviders,
    setCurrentProvider,
} from './model/DocumentProviderThunk';
export { readDealProviderName } from './lib/deal-provider-name.util';
export { resolveCurrentProvider } from './lib/resolve-current-provider.util';
