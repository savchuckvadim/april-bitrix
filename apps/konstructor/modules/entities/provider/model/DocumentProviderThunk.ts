import { resolveSwrCache, SWR_DAY_MS } from '@workspace/api';
// Глубокий импорт файла-констант: баррель pbx-data тянет class-энтити
import { PBX_SALES_KONSTRUCTOR_FIELD_CODES } from '@workspace/pbx-data/entities/field/type/sales/konstructor/pbx-sales-konstructor-field.type';
import type { AppThunk } from '@/modules/app/model/store';
// прямым путём: баррель сделки тянет хуки, а thunk живёт в бандле оболочки
import { DEAL_FIELD_NOT_FOUND, updateDealField } from '../../deal/model/DealThunk';
import { ProviderHelper } from '../lib/api/provider-helper';
import { ProviderSettingsHelper } from '../lib/api/provider-settings-helper';
import { createLatestWriteQueue } from '../lib/latest-write-queue.util';
import { readStoredProviderId, storeProviderId } from '../lib/provider-choice-storage.util';
import { resolveCurrentProvider } from '../lib/resolve-current-provider.util';
import { isPortalSettled, resolveStateProvider } from '../lib/resolve-state-provider.util';
import type { Provider } from './dto';
import { documentProvidertAC } from './DocumentProviderSlice';

/** Версия схемы списка в кэше: меняем вместе с формой ProviderWithRqResponseDto. */
const PROVIDERS_CACHE_VERSION = 1;

/** Подсказка менеджеру: выбор действует, запись в сделку не прошла. */
export const DEAL_PROVIDER_SAVE_ERROR =
    'Поставщик не записался в сделку. Выбор действует, в сделку он уйдёт при сохранении.';

const helper = new ProviderHelper();
const settings = new ProviderSettingsHelper();
// записи поставщика в сделку идут по одной: при быстрой смене остаётся последний выбор
const enqueueDealWrite = createLatestWriteQueue();

const errorText = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

/**
 * Поставщик, которого пользователь выбирал раньше: сервер настроек, а если он
 * не ответил (401 без сессии портала, сеть) или настройки там нет — копия в
 * браузере. Ответ сервера обновляет копию: выбор могли сменить на другом
 * компьютере.
 */
const readUserProviderId = async (domain: string, bxUserId: number): Promise<string | null> => {
    const saved = await settings.readProviderId(domain, bxUserId);
    if (saved) {
        storeProviderId(domain, bxUserId, saved);
        return saved;
    }
    return readStoredProviderId(domain, bxUserId);
};

/**
 * Выбор пользователя на следующий раз: копия в браузере сразу, сервер
 * настроек следом. Сбой сервера выбор не теряет: в этом браузере он останется.
 */
const rememberUserProvider = async (domain: string, bxUserId: number, providerId: string): Promise<void> => {
    storeProviderId(domain, bxUserId, providerId);
    try {
        await settings.writeProviderId(domain, bxUserId, providerId);
    } catch (error) {
        console.warn('provider: настройка пользователя не сохранена на сервере', error);
    }
};

/**
 * Поставщики портала с нашего бэка через swrCache + поставщик по умолчанию
 * из настроек пользователя (сервер, запасная — копия в браузере). Поле сделки
 * и слепок подхватываются отдельно
 * слушателем, когда загружен портал (applyDealProvider).
 */
export const initProviders =
    (domain: string, bxUserId: number): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        dispatch(documentProvidertAC.loading());
        try {
            const [{ value: providers }, preferredId] = await Promise.all([
                resolveSwrCache<Provider[]>({
                    key: {
                        name: 'providers',
                        domain,
                        version: PROVIDERS_CACHE_VERSION,
                    },
                    staleAfterMs: SWR_DAY_MS,
                    fetcher: () => helper.list(domain),
                    onUpdate: fresh =>
                        dispatch(
                            documentProvidertAC.setFetched({
                                providers: fresh,
                                currentId:
                                    getState().documentProvider.current?.id ??
                                    null,
                            }),
                        ),
                }),
                readUserProviderId(domain, bxUserId),
            ]);
            dispatch(
                documentProvidertAC.setFetched({
                    providers,
                    currentId:
                        resolveCurrentProvider(providers, { preferredId })?.id ??
                        null,
                }),
            );
        } catch (error) {
            dispatch(
                documentProvidertAC.failed(
                    errorText(error, 'поставщики не загружены'),
                ),
            );
        }
    };

/**
 * Поставщик сделки при входе: поле сделки (`document_provider` хранит
 * название) → слепок сделки → настройка пользователя → первый. Зовётся
 * слушателем, когда пришли список поставщиков, портал (ключ поля) или
 * поставщик слепка. Пока портал не загружен и не упал, ничего не меняет:
 * слепок поставил бы своего поставщика, через миг поле сделки — другого, и
 * налог в ценах посчитался бы дважды. Выбор этой сессии не перебивается.
 */
export const applyDealProvider = (): AppThunk => (dispatch, getState) => {
    const state = getState();
    const { items, current } = state.documentProvider;
    if (!items.length || !isPortalSettled(state)) return;

    const resolved = resolveStateProvider(state);
    if (resolved && resolved.id !== current?.id) {
        dispatch(documentProvidertAC.setCurrent(resolved.id));
    }
};

/**
 * Поставщик → поле сделки `document_provider` (название). Записи идут по
 * одной, и выполняется только последняя из ожидающих. Возвращает подсказку
 * менеджеру; null — записано, писать некуда (нет сделки, нет поля на портале)
 * или запись уступила более поздней.
 */
const writeDealProvider =
    (name: string): AppThunk<Promise<string | null>> =>
    async (dispatch, getState) => {
        const outcome = await enqueueDealWrite(async () => {
            const dealId = getState().app.dealId;
            if (!dealId) return null;
            const result = await dispatch(
                updateDealField({
                    dealId,
                    value: name,
                    fieldCode: PBX_SALES_KONSTRUCTOR_FIELD_CODES.document_provider,
                }),
            );
            if (!updateDealField.rejected.match(result)) return null;
            if (result.payload === DEAL_FIELD_NOT_FOUND) return null;
            console.warn('provider: поставщик не записан в сделку', result.payload ?? result.error);
            return DEAL_PROVIDER_SAVE_ERROR;
        });
        return outcome.ran ? outcome.value : null;
    };

/**
 * Поставщик в состояние и отметка «выбран в этой сессии». Такого нет в
 * списке — null, ничего не меняется.
 */
const chooseProvider =
    (providerId: string, byManager: boolean): AppThunk<Provider | null> =>
    (dispatch, getState) => {
        const previousId = getState().documentProvider.current?.id ?? null;
        dispatch(documentProvidertAC.setCurrent(providerId));
        const current = getState().documentProvider.current;
        if (current?.id !== providerId) return null;
        dispatch(
            documentProvidertAC.chosen({ byManager, changed: previousId !== providerId }),
        );
        return current;
    };

/**
 * Выбор поставщика менеджером: сразу в состояние, в фоне — в настройки
 * пользователя (дефолт для новых сделок: сервер и копия в браузере) и в поле
 * сделки (легаси писал его при выборе). Возвращает подсказку о неудачной
 * записи в сделку для тоста; null — показывать нечего.
 */
export const setCurrentProvider =
    (providerId: string): AppThunk<Promise<string | null>> =>
    async (dispatch, getState) => {
        const provider = dispatch(chooseProvider(providerId, true));
        if (!provider) return null;
        const { domain, bitrix } = getState().app;
        const bxUserId = Number(bitrix.user?.ID);
        const userDefault =
            domain && Number.isFinite(bxUserId)
                ? rememberUserProvider(domain, bxUserId, providerId)
                : Promise.resolve();
        const [dealWarning] = await Promise.all([
            dispatch(writeDealProvider(provider.name)),
            userDefault,
        ]);
        return dealWarning;
    };

/**
 * Системная установка поставщика (откат формы счёта): состояние и поле
 * сделки. Настройку пользователя не трогает: его последний выбор остаётся
 * дефолтом для новых сделок.
 */
export const setDealProvider =
    (providerId: string): AppThunk<Promise<string | null>> =>
    async dispatch => {
        const provider = dispatch(chooseProvider(providerId, false));
        if (!provider) return null;
        return dispatch(writeDealProvider(provider.name));
    };
