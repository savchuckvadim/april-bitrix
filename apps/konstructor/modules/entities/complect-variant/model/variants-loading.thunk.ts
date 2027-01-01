import type { AppThunk } from '@/modules/app/model/store';
import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import { settleWithin } from '@/modules/shared/lib/settle-within.util';
import { withAttempts } from '@/modules/shared/lib/with-attempts.util';
import { getComplectVariantPbxSmartEntityId } from '../../portal';
import { ComplectVariantHelper } from '../lib/api/complect-variant-helper';
import { complectVariantActions } from './ComplectVariantSlice';
import { selectIsSaleLoading, selectIsSaleUnknown } from './sale.selectors';

const helper = new ComplectVariantHelper();

/** Наш запрос: быстрый отказ повторяется, медленного ответа ждём до этого предела. */
const OWN_REQUEST = { timeoutMs: 20_000 };

/** Сколько отправка сделки ждёт стадии вариантов из Битрикса. */
const STAGES_WAIT_MS = 20_000;

interface VariantsLoading {
    /** Слепки и настройки из нашей базы */
    own: Promise<void>;
    /** Всё вместе с элементами Битрикса */
    all: Promise<void>;
}

/** Последняя начатая загрузка, пока она идёт: её можно дождаться, не начиная новую. */
let current: VariantsLoading | null = null;

/** Номер последней начатой загрузки: опоздавший ответ прежней новую не перебивает. */
let lastRun = 0;

type IsLatest = () => boolean;

/**
 * Слепки вариантов и настройки сделки из нашей базы. Список не пришёл, а настройки
 * пришли — они всё равно берутся: по ним видно, продаются ли варианты вместе.
 */
const loadOwn =
    (domain: string, dealId: number, isLatest: IsLatest): AppThunk<Promise<void>> =>
    async dispatch => {
        const [records, composition] = await Promise.allSettled([
            withAttempts(() => helper.listRecords(domain, dealId), OWN_REQUEST),
            withAttempts(() => helper.getComposition(domain, dealId), OWN_REQUEST),
        ]);
        if (!isLatest()) return;
        const refused = [records, composition].find(
            (result): result is PromiseRejectedResult => result.status === 'rejected',
        );
        if (refused) {
            dispatch(complectVariantActions.failed(requestErrorText(refused.reason, 'варианты не загружены')));
        }
        if (composition.status === 'fulfilled') {
            dispatch(
                complectVariantActions.loaded({
                    records: records.status === 'fulfilled' ? records.value : [],
                    composition: composition.value,
                }),
            );
        }
    };

/** Элементы смарта из Битрикса: названия и стадии вариантов. */
const loadItems =
    (entityTypeId: number, dealId: number, isLatest: IsLatest): AppThunk<Promise<void>> =>
    async dispatch => {
        try {
            const items = await helper.listItems(entityTypeId, dealId);
            if (isLatest()) dispatch(complectVariantActions.itemsLoaded(items));
        } catch (error) {
            if (!isLatest()) return;
            dispatch(complectVariantActions.failed(requestErrorText(error, 'стадии вариантов не загружены')));
        }
    };

/**
 * Варианты комплекта текущей сделки: слепки из базы конструктора, элементы из
 * Битрикса (ради стадии) и настройки сборки. Заодно восстанавливает, какой
 * вариант был открыт — это хранится в настройках сделки.
 *
 * Грузится двумя потоками. Слепки и настройки — из нашей базы, быстро: по ним
 * вход решает, вести ли на экран вариантов. Элементы Битрикса (названия,
 * стадии) идут рядом и вход не держат — экран показывает их, когда придут.
 * Сам thunk завершается, когда пришло всё: после правок вызывающий ждёт полное
 * обновление.
 *
 * Указатели сводит редьюсер `loaded`. Вариант из настроек сделки становится
 * подсказкой `lastOpenVariantSmartId` («открывали в прошлый раз»). Активный
 * указатель `openVariantSmartId` на входе пуст: живое состояние поднято из
 * слепка сделки и варианту равно не обязано. Его ставят только действия
 * сессии, а повторное чтение списка его сохраняет.
 *
 * Смарт на портале не установлен — слайс остаётся пустым, конструктор
 * работает как раньше.
 */
export const fetchComplectVariants = (): AppThunk<Promise<void>> => (dispatch, getState) => {
    const state = getState();
    const { dealId, domain } = state.app;
    const entityTypeId = getComplectVariantPbxSmartEntityId(state.portal.current);
    if (!dealId || !domain || !entityTypeId) return Promise.resolve();

    dispatch(complectVariantActions.loading());
    lastRun += 1;
    const run = lastRun;
    const isLatest = () => run === lastRun;
    const items = dispatch(loadItems(entityTypeId, dealId, isLatest));
    const own = dispatch(loadOwn(domain, dealId, isLatest));
    const all = Promise.all([own, items]).then(() => {
        if (isLatest()) current = null;
    });
    current = { own, all };
    return all;
};

/**
 * Дождаться загрузки списка, которая уже идёт (статус `loading`). Второго
 * запроса нет; ничего не грузится — сразу.
 */
export const waitComplectVariantsLoading = (): Promise<void> => current?.all ?? Promise.resolve();

/** Список не загрузился — загружается ещё раз; итог видно по статусу, ждать его вызывающий не обязан. */
export const reloadFailedVariants = (): AppThunk => (dispatch, getState) => {
    if (getState().complectVariant.status === 'error') void dispatch(fetchComplectVariants());
};

/**
 * Дождаться, пока станет видно, что продаётся: не загрузившийся список грузится
 * ещё раз, идущая загрузка дожидается. Стадий из Битрикса ждут, только когда
 * варианты продаются вместе; не дождались — следующий вызов запросит их заново, а
 * поздний ответ до тех пор ещё пригодится. Обычной сделке ждать нечего. Чем
 * кончилось, говорят selectIsSaleUnknown и selectIsSaleLoading.
 */
export const ensureSaleKnown = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const isFailed = selectIsSaleUnknown(getState());
    if (!isFailed && !selectIsSaleLoading(getState())) return;
    if (isFailed || !current) void dispatch(fetchComplectVariants());
    const loading = current;
    if (!loading) return;
    await loading.own;
    if (!selectIsSaleLoading(getState())) return;
    const { timedOut } = await settleWithin(loading.all, STAGES_WAIT_MS);
    if (timedOut && current === loading) current = null;
};
