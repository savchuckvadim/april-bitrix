import { getCrmUrl } from '@workspace/bitrix';
import { ensureFirstVariant } from '@/modules/entities/complect-variant';
import { selectIsNextPeriodUnsaved, selectIsPeriodSwitching } from '@/modules/entities/service-offer';
// прямыми путями, мимо баррелей
import { settlePeriodWrites } from '@/modules/entities/service-offer/lib/settle-period-writes.util';
import { dealSendActions } from '@/modules/features/deal-send/model/DealSendSlice';
import {
    ensureNextPeriodSaved,
    saveDealBeforeDocument,
    selectIsDealNotSaved,
} from '@/modules/features/deal-send/model/deal-send-thunk';
import { IS_PROD } from '../consts/app-global';
import { appActions } from './AppSlice';
import type { AppThunk, RootState } from './store';

export interface DocumentRunOptions {
    /**
     * После документа на экране есть ещё шаг (передача в отдел сервиса) или
     * результат, который нужно прочитать: в сделку не уходим, её откроет сам
     * экран через openDealPage. Функция решает по состоянию после задачи.
     */
    stay?: boolean | ((state: RootState) => boolean);
}

/**
 * Уход в карточку сделки: экран загрузки остаётся до ухода страницы. Вне
 * Битрикса или без сделки ничего не делает и отвечает false.
 */
export const openDealPage = (): AppThunk<boolean> => (dispatch, getState) => {
    const { domain, dealId } = getState().app;
    const url = IS_PROD ? getCrmUrl(domain, 'deal', dealId) : null;
    if (!url) return false;
    dispatch(appActions.setBusy('Открываю сделку…'));
    (window.top ?? window).location.replace(url);
    return true;
};

/**
 * Документ следующего периода отдела сервиса ложится в его элемент смарта: без
 * элемента файлы и номера заменили бы данные действующего договора в сделке.
 * Элемента ещё нет — он создаётся здесь, и введённое до него дописывается, пока
 * окно не ушло в сделку; не создался — документа нет, причину показывает
 * объявление о сохранении сделки.
 */
const isPeriodReady = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    const isUnsaved = selectIsNextPeriodUnsaved(getState());
    const reason = await dispatch(ensureNextPeriodSaved());
    if (isUnsaved && !reason) await settlePeriodWrites(getState);
    if (reason && getState().dealSend.failure === null) {
        dispatch(dealSendActions.failureNoted(`Документ не сформирован. Следующий период не сохранён: ${reason}`));
    }
    return reason === null;
};

/**
 * Документ → сделка: экран загрузки на всё время генерации, повторное
 * нажатие ничего не запускает. В Битриксе после успеха уводим окно в
 * сделку — экран остаётся до ухода страницы; вне Битрикса или при ошибке
 * снимаем его, и менеджер видит результат на экране. Перед задачей ждёт
 * создания варианта сделки, если ему пора (ensureFirstVariant), чтобы документ
 * ушёл уже с вариантом, и того, что бэк принял сохранение сделки, если сборка
 * менялась (saveDealBeforeDocument, не дольше 8 с; подтверждение записи идёт в
 * фоне): сбой сохранения документ не останавливает. Сделка при этом не записалась —
 * в неё не уходим: документ готов, а причину и «Пересохранить» показывает
 * DealSaveFailureNotice.
 */
export const runDocumentToDeal =
    (
        message: string,
        task: () => Promise<boolean>,
        { stay = false }: DocumentRunOptions = {},
    ): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        // период переключается: документ собрался бы наполовину из прежнего
        if (getState().app.busy || selectIsPeriodSwitching(getState())) return false;
        dispatch(appActions.setBusy(message));
        let ok = false;
        let isSaveAwaited = false;
        try {
            if (!(await dispatch(isPeriodReady()))) return false;
            // Вариант заводится до задачи: страница уходит в сделку сразу после
            // успеха и оборвала бы создание, оставив элемент смарта без записи.
            // Сбой создания документ не останавливает (ошибка уже в слайсе и в тосте).
            await dispatch(ensureFirstVariant());
            // товары и поля сделки — в очередь бэка до документа, по тому же правилу, что «Далее» на «Ценах»
            isSaveAwaited = await dispatch(saveDealBeforeDocument());
            ok = await task();
        } finally {
            const isStaying = typeof stay === 'function' ? stay(getState()) : stay;
            const isDealBehind = isSaveAwaited && selectIsDealNotSaved(getState());
            const isLeaving = ok && !isStaying && !isDealBehind && dispatch(openDealPage());
            if (!isLeaving) dispatch(appActions.setBusy(null));
        }
        return ok;
    };
