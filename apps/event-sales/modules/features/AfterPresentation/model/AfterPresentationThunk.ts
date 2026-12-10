import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { checkPresentationData } from '../data/check-presentation';
import { PRESENTATION_REPORT_PERSIST_TEXT } from '../data/presentation-report.texts';
import { presentationReportEventKey } from '../lib/check-presentation.event-key';
import { selectReportSubmitOverrides } from '../lib/check-presentation.submit';
import { afterPresentationActions } from './AfterPresentationSlice';
import {
    persistCheckPresentation,
    type CheckPresentationPersistResult,
} from './CheckPresentationPersistThunk';
import { writeInterlocutorPostToContact } from './InterlocutorPostThunk';

/**
 * Загрузка формы отчёта о презентации: встроенный состав (восемь пунктов
 * из набора бэка + плановая дата покупки). Зовётся листенером на
 * setPortal.
 */
export const initCheckPresentation =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        if (getState().afterPresentation.initialized) return;
        dispatch(
            afterPresentationActions.setInitialized({
                items: checkPresentationData,
            }),
        );
    };

/**
 * Открыто событие — ответы формы принадлежат ему: другое событие или
 * другой клиент — ответы прошлого гаснут (см. `bindToEvent`).
 */
export const bindPresentationReportToEvent =
    () => (dispatch: AppDispatch, getState: AppGetState) => {
        dispatch(
            afterPresentationActions.bindToEvent({
                key: presentationReportEventKey(getState()),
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
 * Сохраняет форму сама отправка (SendThunk) — после проверки обязательных
 * пунктов, ДО сборки payload: в payload уходит тот же снимок, что лёг в
 * карточку.
 *
 * - ни одна сущность НЕ ПРИНЯЛА ответы (сеть, права, удалённая сущность) →
 *   первый раз отчёт не уходит, под формой — что случилось и что «Отправить»
 *   ещё раз отправит отчёт: временный сбой сети повтор лечит, а отказ
 *   портала (нет прав на компанию, своей сделки нет) повтор не вылечит —
 *   поэтому второй отказ отправку уже не держит, ответы уедут payload'ом и
 *   их запишет сервер;
 * - писать оказалось НЕКУДА (полей нет в слепке) либо некому (ни компании,
 *   ни сделки, ни лида) → предупреждение своим текстом, но отправка идёт;
 * - приняли не все → предупреждение, отправка идёт.
 *
 * Повторный вызов во время записи (двойной клик «Отправить») ничего не
 * делает и отправку не продолжает — её ведёт первый вызов.
 *
 * Запись идёт секунды, и менеджер может за это время открыть другое
 * событие (сессия отчёта сменилась — `bindToEvent`). Итог записи тогда не
 * про его форму: ни подтверждения, ни сообщения о записи, ни отметки
 * отказа в чужую сессию не ставим, отправку не продолжаем. Уход к списку
 * и возврат в то же дело сессию не меняют — итог встаёт на место.
 */
export const submitCheckPresentation =
    () =>
    async (dispatch: AppDispatch, getState: AppGetState): Promise<boolean> => {
        if (getState().afterPresentation.isSaving) return false;
        const sessionKey = getState().afterPresentation.eventKey;
        const isSameSession = () =>
            getState().afterPresentation.eventKey === sessionKey;

        dispatch(afterPresentationActions.setSaving({ status: true }));
        // Коммит до записи: персист пишет именно committed-снимок. Собранная
        // строка «С какой системой работает» и должность контакта — только
        // в снимке, форма остаётся как набрана.
        dispatch(
            afterPresentationActions.commitAnswers({
                overrides: selectReportSubmitOverrides(getState()),
            }),
        );

        try {
            const result = await dispatch(persistCheckPresentation());
            if (!isSameSession()) return false;

            if (result.isTotalFailure) {
                if (!getState().afterPresentation.writeRefused) {
                    dispatch(
                        afterPresentationActions.setWriteRefused({
                            status: true,
                        }),
                    );
                    dispatch(
                        afterPresentationActions.setPersistError({
                            message:
                                PRESENTATION_REPORT_PERSIST_TEXT.totalFailure,
                        }),
                    );
                    return false;
                }
                dispatch(
                    afterPresentationActions.setPersistError({
                        message: PRESENTATION_REPORT_PERSIST_TEXT.viaServer,
                    }),
                );
            } else {
                dispatch(
                    afterPresentationActions.setPersistError({
                        message: persistWarning(result),
                    }),
                );
            }
            dispatch(afterPresentationActions.setConfirmed({ status: true }));
            // Должность — в контакт с пустой должностью; отправку не ждёт.
            void dispatch(writeInterlocutorPostToContact());
            return true;
        } finally {
            // Чужая сессия начиналась с чистыми флагами и могла уже сама
            // начать запись — её флаг не трогаем.
            if (isSameSession()) {
                dispatch(afterPresentationActions.setSaving({ status: false }));
            }
        }
    };
