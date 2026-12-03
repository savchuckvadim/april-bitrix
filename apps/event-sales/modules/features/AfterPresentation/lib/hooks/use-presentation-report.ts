'use client';

import { useId, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { afterPresentationActions } from '../../model/AfterPresentationSlice';
import type {
    CheckPresentationItem,
    CheckPresentationValue,
} from '../../type/check-presentation-type';
import {
    desireDraftFromValue,
    toDesireChoice,
    type DesireDraft,
} from '../check-presentation.desire';
import { pickReportItems } from '../check-presentation.items';
import { getMissingRequiredIds } from '../check-presentation.validation';

export interface PresentationReportView {
    /**
     * id поля пункта, уникальный для ЭТОГО экземпляра формы: при открытом
     * окне «Осталось заполнить» форма на экране дважды (карточка и окно), и
     * id по одному коду пункта повторялся бы в DOM.
     */
    fieldId: (itemId: string) => string;
    /** Пункты формы по порядку (в окне предпроверки — только переданные). */
    items: CheckPresentationItem[];
    answers: Record<string, CheckPresentationValue>;
    /** Черновик пункта «Желание» по id: выбор и причина. */
    desireOf: (id: string) => DesireDraft;
    /** Обязательные, на которые не ответили (подсветка после попытки отправки). */
    missingIds: string[];
    /** Идёт запись ответов в карточку клиента. */
    isSaving: boolean;
    /** Ответы не записались (полностью или частично). */
    persistError: string | null;
    /** Текст пункта целиком — у пункта одно поле. */
    setAnswer: (id: string, value: CheckPresentationValue) => void;
    /** Значение переключателя «Хочу / Не хочу / Не выяснил»; чужое игнорируется. */
    setDesireChoice: (id: string, value: string) => void;
    setDesireReason: (id: string, reason: string) => void;
}

/**
 * Состояние формы отчёта о презентации: ответы, черновик «Желания»,
 * подсветка незаполненного.
 *
 * `onlyIds` — окно предпроверки: показать только эти пункты (снимок
 * пустых на момент открытия окна, см. `pickReportItems`).
 *
 * Незаполненные обязательные пункты подсвечиваются после первой попытки
 * отправки (`showMissing`), а в окне предпроверки — сразу: туда менеджер
 * приходит именно за ними. Подсветка живая — гаснет, как только пункт
 * заполнили.
 */
export const usePresentationReport = (
    onlyIds?: readonly string[],
): PresentationReportView => {
    const dispatch = useAppDispatch();
    const formId = useId();
    const items = useAppSelector(
        s => s.afterPresentation.checkPresentation.items,
    );
    const answers = useAppSelector(
        s => s.afterPresentation.checkPresentation.answers,
    );
    const desire = useAppSelector(
        s => s.afterPresentation.checkPresentation.desire,
    );
    const showMissing = useAppSelector(s => s.afterPresentation.showMissing);
    const isSaving = useAppSelector(s => s.afterPresentation.isSaving);
    const persistError = useAppSelector(s => s.afterPresentation.persistError);

    const visible = useMemo(
        () => pickReportItems(items, onlyIds),
        [items, onlyIds],
    );

    return {
        fieldId: itemId => `${formId}-${itemId}`,
        items: visible,
        answers,
        desireOf: id => desire[id] ?? desireDraftFromValue(answers[id]),
        missingIds:
            showMissing || onlyIds
                ? getMissingRequiredIds(visible, answers, desire)
                : [],
        isSaving,
        persistError,
        setAnswer: (id, value) =>
            dispatch(afterPresentationActions.setAnswer({ id, value })),
        setDesireChoice: (id, value) => {
            const choice = toDesireChoice(value);
            if (choice) {
                dispatch(
                    afterPresentationActions.setDesireChoice({ id, choice }),
                );
            }
        },
        setDesireReason: (id, reason) =>
            dispatch(afterPresentationActions.setDesireReason({ id, reason })),
    };
};
