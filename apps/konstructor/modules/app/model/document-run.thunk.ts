import { getCrmUrl } from '@workspace/bitrix';
import { ensureFirstVariant } from '@/modules/entities/complect-variant';
// прямым путём, мимо барреля с UI
import { saveDealBeforeDocument } from '@/modules/features/deal-send/model/deal-send-thunk';
import { IS_PROD } from '../consts/app-global';
import { appActions } from './AppSlice';
import type { AppThunk } from './store';

/**
 * Документ → сделка: экран загрузки на всё время генерации, повторное
 * нажатие ничего не запускает. В Битриксе после успеха уводим окно в
 * сделку — экран остаётся до ухода страницы; вне Битрикса или при ошибке
 * снимаем его, и менеджер видит результат на экране. Перед задачей ждёт
 * создания варианта сделки, если ему пора (ensureFirstVariant), чтобы документ
 * ушёл уже с вариантом, и того, что бэк принял сохранение сделки, если сборка
 * менялась (saveDealBeforeDocument, не дольше 8 с; подтверждение записи идёт в
 * фоне): сбой сохранения документ не останавливает.
 */
export const runDocumentToDeal =
    (message: string, task: () => Promise<boolean>): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        if (getState().app.busy) return false;
        dispatch(appActions.setBusy(message));
        let ok = false;
        try {
            // Вариант заводится до задачи: страница уходит в сделку сразу после
            // успеха и оборвала бы создание, оставив элемент смарта без записи.
            // Сбой создания документ не останавливает (ошибка уже в слайсе и в тосте).
            await dispatch(ensureFirstVariant());
            // товары и поля сделки — в очередь бэка до документа, по тому же правилу, что «Далее» на «Ценах»
            await dispatch(saveDealBeforeDocument());
            ok = await task();
        } finally {
            const { domain, dealId } = getState().app;
            const url = ok && IS_PROD ? getCrmUrl(domain, 'deal', dealId) : null;
            if (url) {
                dispatch(appActions.setBusy('Открываю сделку…'));
                (window.top ?? window).location.replace(url);
            } else {
                dispatch(appActions.setBusy(null));
            }
        }
        return ok;
    };
