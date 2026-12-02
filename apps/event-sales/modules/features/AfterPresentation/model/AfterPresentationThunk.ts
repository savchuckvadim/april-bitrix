import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { checkPresentationData } from '../data/check-presentation';
import { PRESENTATION_REPORT_PERSIST_TEXT } from '../data/presentation-report.texts';
import { withPortalOptions } from '../lib/check-presentation.options';
import { afterPresentationActions } from './AfterPresentationSlice';
import {
    persistCheckPresentation,
    type CheckPresentationPersistResult,
} from './CheckPresentationPersistThunk';

/**
 * Загрузка формы отчёта о презентации: встроенный состав (восемь пунктов
 * из набора бэка + плановая дата покупки) и варианты справочников со
 * слепка портала. Зовётся листенером на setPortal — слепок к этому моменту
 * в сторе.
 */
export const initCheckPresentation =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        if (state.afterPresentation.initialized) return;
        const portal = state.portal.portal;
        dispatch(
            afterPresentationActions.setInitialized({
                items: withPortalOptions(checkPresentationData, {
                    deal: portal?.bitrixDeal?.bitrixfields,
                    company: portal?.company?.bitrixfields,
                    lead: portal?.lead?.bitrixfields,
                }),
            }),
        );
    };

/**
 * Чем предупредить менеджера, когда записалось не всё. null — записалось
 * всё, что портал вообще мог принять.
 *
 * «Некуда писать» идёт первым и своим текстом: это не сбой записи, а
 * отсутствие полей на портале, и менеджеру важно знать, что ответы всё
 * равно уедут — с отчётом, а не в никуда. У «нет полей» и «нет самой
 * карточки» тексты РАЗНЫЕ: первый зовёт проверить поля на портале, второй —
 * говорит, что проверять нечего.
 */
const persistWarning = (
    result: CheckPresentationPersistResult,
): string | null => {
    if (result.noTargets) return PRESENTATION_REPORT_PERSIST_TEXT.noTargets;
    if (result.nothingWritten) {
        return PRESENTATION_REPORT_PERSIST_TEXT.nothingWritten;
    }
    if (result.failed.length) return PRESENTATION_REPORT_PERSIST_TEXT.partial;
    return null;
};

/**
 * Шаг отправки отчёта: зафиксировать ответы формы и записать их в карточку
 * клиента. `true` — отправка продолжается, `false` — нет.
 *
 * Раньше это делала кнопка «Сохранить» модального опросника; форма теперь
 * стоит на месте комментария, и сохраняет её сама отправка (SendThunk) —
 * после проверки обязательных пунктов, ДО сборки payload: в payload уходит
 * тот же снимок, что лёг в карточку.
 *
 * - ни одна сущность НЕ ПРИНЯЛА ответы (портал отказал) → подтверждения
 *   нет, под формой честное сообщение, отчёт не отправляется: повтор
 *   осмыслен, отправка может пройти со второго раза;
 * - писать оказалось НЕКУДА (полей нет в слепке) либо некому (ни компании,
 *   ни сделки, ни лида) → предупреждение своим текстом, но отправка идёт:
 *   payload `presentation.survey` — оставшийся путь ответов на портал;
 * - приняли не все → предупреждение, отправка идёт.
 *
 * Повторный вызов во время записи (двойной клик «Отправить») ничего не
 * делает и отправку не продолжает — её ведёт первый вызов.
 */
export const submitCheckPresentation =
    () =>
    async (dispatch: AppDispatch, getState: AppGetState): Promise<boolean> => {
        if (getState().afterPresentation.isSaving) return false;
        dispatch(afterPresentationActions.setSaving({ status: true }));
        // Коммит до записи: персист пишет именно committed-снимок.
        dispatch(afterPresentationActions.commitAnswers());

        try {
            const result = await dispatch(persistCheckPresentation());

            if (result.isTotalFailure) {
                dispatch(
                    afterPresentationActions.setPersistError({
                        message: PRESENTATION_REPORT_PERSIST_TEXT.totalFailure,
                    }),
                );
                return false;
            }

            dispatch(
                afterPresentationActions.setPersistError({
                    message: persistWarning(result),
                }),
            );
            dispatch(afterPresentationActions.setConfirmed({ status: true }));
            return true;
        } finally {
            dispatch(afterPresentationActions.setSaving({ status: false }));
        }
    };
