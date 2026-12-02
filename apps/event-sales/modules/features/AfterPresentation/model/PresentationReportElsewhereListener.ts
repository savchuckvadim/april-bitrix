import type { AppStartListening } from '@/modules/app/model/store';
// Прямые пути: барель каталога анкет тянет транспорт.
import { questionnaireCatalogActions } from '@/modules/entities/Questionnaire/model/QuestionnaireCatalogSlice';
import { isSameAskedElsewhere } from '@/modules/entities/Questionnaire/lib/questionnaire-asked-elsewhere';
import { selectPresentationReportFieldCodes } from '../lib/check-presentation.selectors';

/**
 * Отчёт о презентации на экране → анкеты не спрашивают его поля второй
 * раз (плановая дата покупки в «Клиенте на решении» и анкетах отчёта).
 *
 * Анкеты — сущность, отчёт — фича: сущность о фиче не знает, поэтому
 * набор полей ей кладёт этот листенер. Применимость отчёта меняют самые
 * разные действия (отметка презентации, тип меню, настройки портала,
 * режим отдела, сброс формы), поэтому слушаем все и кладём набор только
 * когда он действительно изменился — счёт дешёвый, лишних действий нет.
 */
export const startPresentationReportElsewhereListener = (
    startAppListening: AppStartListening,
): void => {
    startAppListening({
        predicate: () => true,
        effect: (_action, listenerApi) => {
            const state = listenerApi.getState();
            const next = selectPresentationReportFieldCodes(state);
            const current = state.questionnaireCatalog.askedElsewhere;
            if (isSameAskedElsewhere(current, next)) return;
            listenerApi.dispatch(
                questionnaireCatalogActions.setAskedElsewhere(next),
            );
        },
    });
};
