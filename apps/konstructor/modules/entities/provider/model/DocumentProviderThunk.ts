import { resolveSwrCache, SWR_DAY_MS } from '@workspace/api';
// Глубокий импорт файла-констант: баррель pbx-data тянет class-энтити
import { PBX_SALES_KONSTRUCTOR_FIELD_CODES } from '@workspace/pbx-data/entities/field/type/sales/konstructor/pbx-sales-konstructor-field.type';
import type { AppThunk } from '@/modules/app/model/store';
// прямыми путями: thunk живёт в бандле оболочки, баррель периода тянет слепок
import { writePeriodField } from '../../service-offer/model/PeriodFieldThunk';
import { selectOpenPeriod } from '../../service-offer/model/period-fields.selectors';
import type { ServicePeriodMode } from '../../service-offer/model/types';
import { ProviderHelper } from '../lib/api/provider-helper';
import { ProviderSettingsHelper } from '../lib/api/provider-settings-helper';
import { createLatestWriteQueue } from '../lib/latest-write-queue.util';
import { readStoredProviderChoice, storeProviderChoice } from '../lib/provider-choice-storage.util';
import { resolveCurrentProvider } from '../lib/resolve-current-provider.util';
import { isPortalSettled, resolveStateProvider } from '../lib/resolve-state-provider.util';
import { pickUserProviderChoice } from '../lib/user-provider-choice.util';
import type { Provider } from './dto';
import { documentProvidertAC } from './DocumentProviderSlice';

/** Версия схемы списка в кэше: меняем вместе с формой ProviderWithRqResponseDto. */
const PROVIDERS_CACHE_VERSION = 1;

/** Подсказка менеджеру: выбор действует, запись в сделку не прошла. */
export const DEAL_PROVIDER_SAVE_ERROR =
    'Поставщик не записался в сделку. Выбор действует, в сделку он уйдёт при сохранении.';

const helper = new ProviderHelper();
const settings = new ProviderSettingsHelper();
// записи идут по одной: при быстрой смене остаётся последний выбор (свои очереди у сделки, смарта и настройки)
const dealWrites: Readonly<Record<ServicePeriodMode, ReturnType<typeof createLatestWriteQueue>>> = {
    deal: createLatestWriteQueue(),
    smart: createLatestWriteQueue(),
};
const enqueueUserWrite = createLatestWriteQueue();

const errorText = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

/**
 * Поставщик, которого пользователь выбирал раньше: более свежий из сервера
 * настроек и копии в браузере. Сервер не ответил (401 без сессии портала, сеть)
 * или пуст — копия. Сервер свежее копии — копия обновляется (выбор сменили на
 * другом компьютере); копия свежее — сервер её не перетирает.
 */
const readUserProviderId = async (domain: string, bxUserId: number): Promise<string | null> => {
    const server = await settings.readChoice(domain, bxUserId);
    const local = readStoredProviderChoice(domain, bxUserId);
    const picked = pickUserProviderChoice(server, local);
    if (server && picked === server) storeProviderChoice(domain, bxUserId, server);
    return picked?.providerId ?? null;
};

/**
 * Выбор пользователя на следующий раз: копия в браузере сразу, сервер
 * настроек следом через очередь «последний выбор». Сбой сервера выбор не
 * теряет: в этом браузере он останется.
 */
const rememberUserProvider = async (domain: string, bxUserId: number, providerId: string): Promise<void> => {
    const choice = { providerId, savedAt: Date.now() };
    storeProviderChoice(domain, bxUserId, choice);
    try {
        await enqueueUserWrite(() => settings.writeChoice(domain, bxUserId, choice));
    } catch (error) {
        console.warn('provider: настройка пользователя не сохранена на сервере', error);
    }
};

/**
 * Поставщики портала с нашего бэка через swrCache + поставщик по умолчанию
 * из настроек пользователя (сервер или копия в браузере, что свежее). Поле
 * сделки и слепок подхватываются отдельно слушателем, когда загружен портал
 * (applyDealProvider). Свежий список, пришедший раньше настройки пользователя,
 * не заменяется сохранённым старым.
 */
export const initProviders =
    (domain: string, bxUserId: number): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        dispatch(documentProvidertAC.loading());
        let isFirstDispatched = false;
        let fresh: Provider[] | null = null;
        try {
            const [{ value: cached }, preferredId] = await Promise.all([
                resolveSwrCache<Provider[]>({
                    key: {
                        name: 'providers',
                        domain,
                        version: PROVIDERS_CACHE_VERSION,
                    },
                    staleAfterMs: SWR_DAY_MS,
                    fetcher: () => helper.list(domain),
                    onUpdate: list => {
                        fresh = list;
                        // первый setFetched ещё впереди: он возьмёт свежий список сам
                        if (!isFirstDispatched) return;
                        dispatch(
                            documentProvidertAC.setFetched({
                                providers: list,
                                currentId: getState().documentProvider.current?.id ?? null,
                            }),
                        );
                    },
                }),
                readUserProviderId(domain, bxUserId),
            ]);
            const providers = fresh ?? cached;
            isFirstDispatched = true;
            dispatch(
                documentProvidertAC.setFetched({
                    providers,
                    currentId: resolveCurrentProvider(providers, { preferredId })?.id ?? null,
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

/** Итог записи поставщика в сделку для менеджера: подсказка или null. */
type DealWriteOutcome = string | null;

/**
 * Поставщик → поле сделки `document_provider` (название), в следующем периоде
 * отдела сервиса — в его смарт: поставщик действующего договора не меняется. Записи идут по
 * одной, выполняется только последняя из ожидающих. Портал ещё грузится —
 * запись откладывается до него (слушатель портала); портал упал — писать
 * некуда, как при «поля нет». Возвращает подсказку менеджеру, только если
 * не удалась запись последнего выбора; null — записано, писать некуда,
 * отложено или запись уступила более поздней.
 */
const writeDealProvider =
    (name: string): AppThunk<Promise<DealWriteOutcome>> =>
    async (dispatch, getState) => {
        const period = selectOpenPeriod(getState());
        const outcome = await dealWrites[period](async (): Promise<DealWriteOutcome> => {
            const state = getState();
            const dealId = state.app.dealId;
            if (!dealId || state.portal.status === 'failed') return null;
            if (state.portal.status !== 'succeeded') {
                dispatch(documentProvidertAC.dealWriteDeferred());
                return null;
            }
            const written = await dispatch(
                writePeriodField({
                    dealId,
                    value: name,
                    code: PBX_SALES_KONSTRUCTOR_FIELD_CODES.document_provider,
                    period,
                }),
            );
            if (written.kind !== 'failed') return null;
            console.warn('provider: поставщик не записан в сделку', written.error);
            return DEAL_PROVIDER_SAVE_ERROR;
        });
        // запись уступила более поздней или пока шла, выбрали другого: итог не про этот выбор
        return outcome.ran && outcome.isLatest ? outcome.value : null;
    };

/**
 * Портал загрузился после выбора менеджера → в сделку уходит последний
 * выбор (текущий поставщик). Портал упал — писать некуда, молча. Подсказок
 * нет: менеджер уже ушёл от момента выбора, а сбой записи видно в консоли.
 */
export const writeDeferredDealProvider = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    if (!state.documentProvider.dealWritePending) return;
    dispatch(documentProvidertAC.dealWriteSettled());
    const current = state.documentProvider.current;
    if (!current || state.portal.status !== 'succeeded') return;
    await dispatch(writeDealProvider(current.name));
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
            documentProvidertAC.chosen({ byManager, changed: previousId !== providerId, previousId }),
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
