import { eventItemActions } from '@/modules/widgets/EventItem/model/EventItemSlice';
// Прямой путь: барель отчёта о презентации тянет UI формы.
import { bindPresentationReportToEvent } from '@/modules/features/AfterPresentation/model/AfterPresentationThunk';
import type { AppStartListening } from '../store';

/**
 * Открыли форму события → ответы отчёта о презентации принадлежат ему.
 *
 * Отправка по клиенту А может встать на окне связи с заявкой, чек-листе
 * или перехвате; менеджер возвращается к списку и открывает презентацию
 * клиента Б. Возврат к списку отчёт не сбрасывает (комментарий и ответы
 * того же дела должны пережить «отошёл к списку и вернулся»), поэтому
 * чужие ответы гасятся на ОТКРЫТИИ: другое дело или другой клиент — форма
 * чистая, то же — ответы на месте.
 */
export const startPresentationReportEventListener = (
    startAppListening: AppStartListening,
): void => {
    startAppListening({
        actionCreator: eventItemActions.setEventItemMenuStatus,
        effect: (action, listenerApi) => {
            if (!action.payload.status) return;
            listenerApi.dispatch(bindPresentationReportToEvent());
        },
    });
};
