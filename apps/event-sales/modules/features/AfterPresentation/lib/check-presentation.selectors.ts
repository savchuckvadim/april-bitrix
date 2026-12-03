import type { RootState } from '@/modules/app/model/store';
import { PresentationProp } from '@/modules/entities/EventPresentation/model/PresSlice';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { getIsTmcMode } from '@/modules/app/lib/utills/app-state-util';
import { buildCheckPresentationCommentPretty } from './check-presentation.format';
import {
    getMissingRequiredIds,
    isAnswerFilled,
} from './check-presentation.validation';

/**
 * Применим ли отчёт о презентации вообще: домен с withCheckPresentation,
 * форма загружена, презентация проведена (плановая или незапланированная),
 * событие результативное и режим — отдел продаж: ТМЦ отчёт о презентации
 * не заполняет (легаси).
 */
export const selectIsCheckPresentationApplicable = (
    state: RootState,
): boolean => {
    const withCheckPresentation = state.app.config.withCheckPresentation;
    const initialized = state.afterPresentation.initialized;

    const presentation = state.eventPresentation;
    const isSomePresentation =
        presentation[PresentationProp.IS_PRESENTATION_DONE] ||
        presentation[PresentationProp.IS_UNPLANNED_PRESENTATION];

    const isResult =
        state.eventItemMenu.type === EventItemResultType.RESULT ||
        state.eventItemMenu.type === EventItemResultType.NEW;

    // ТМЦ презентации не проводит и отчёт не заполняет — в его режиме форму
    // не показываем (gsr 06.11.2026: анкета ОП всплывала у ТМЦ-менеджера).
    const isTmc = getIsTmcMode(state);

    return Boolean(
        withCheckPresentation &&
            initialized &&
            isSomePresentation &&
            isResult &&
            !isTmc,
    );
};

/** Ответы записаны в карточку и зафиксированы (готов к отправке). */
export const selectIsCheckPresentationSatisfied = (state: RootState): boolean =>
    selectIsCheckPresentationApplicable(state) &&
    state.afterPresentation.isConfirmed;

/** Текст отчёта из зафиксированного снимка — для склейки с комментарием. */
export const selectCheckPresentationComment = (state: RootState): string =>
    buildCheckPresentationCommentPretty(
        state.afterPresentation.checkPresentation.items,
        state.afterPresentation.checkPresentation.committed,
    );

/** Нужно ли перед отправкой зафиксировать отчёт и записать его в карточку. */
export const selectNeedAfterPresentation = (state: RootState): boolean =>
    selectIsCheckPresentationApplicable(state) &&
    !selectIsCheckPresentationSatisfied(state);

/**
 * Обязательные пункты отчёта, на которые ещё не ответили (рабочая копия
 * формы). Отчёт неприменим к событию — требовать нечего.
 */
export const selectPresentationReportMissingIds = (
    state: RootState,
): string[] =>
    selectIsCheckPresentationApplicable(state)
        ? getMissingRequiredIds(
              state.afterPresentation.checkPresentation.items,
              state.afterPresentation.checkPresentation.answers,
              state.afterPresentation.checkPresentation.desire,
          )
        : [];

/** Какие поля спрашивает отчёт на экране и на какие уже ответили. */
export interface PresentationReportFieldCodes {
    asked: string[];
    answered: string[];
}

const NO_FIELD_CODES: PresentationReportFieldCodes = {
    asked: [],
    answered: [],
};

/**
 * Поля, которые сейчас спрашивает отчёт о презентации, — чтобы чек-листы
 * звонка («Клиент на решении» и анкеты отчёта) не спрашивали их второй раз
 * (плановую дату покупки). Отчёт не на экране — пусто.
 */
export const selectPresentationReportFieldCodes = (
    state: RootState,
): PresentationReportFieldCodes => {
    if (!selectIsCheckPresentationApplicable(state)) return NO_FIELD_CODES;
    const { items, answers, desire } = state.afterPresentation.checkPresentation;
    return {
        asked: items.map(item => item.code),
        answered: items
            .filter(item =>
                isAnswerFilled(item, answers[item.id], desire[item.id]),
            )
            .map(item => item.code),
    };
};
