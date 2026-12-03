'use client';

import { useId, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { afterPresentationActions } from '../../model/AfterPresentationSlice';
import type {
    CheckPresentationItem,
    CheckPresentationValue,
} from '../../type/check-presentation-type';
import type { SurveyBlockDraft } from '../check-presentation.blocks';
import {
    desireDraftFromValue,
    toDesireChoice,
    type DesireDraft,
} from '../check-presentation.desire';
import { getMissingRequiredIds } from '../check-presentation.validation';

export interface PresentationReportView {
    /**
     * id поля пункта, уникальный для ЭТОГО экземпляра формы: при открытом
     * окне «Осталось заполнить» форма на экране дважды (карточка и окно), и
     * id по одному коду пункта повторялся бы в DOM.
     */
    fieldId: (itemId: string) => string;
    /** Пункты формы по порядку (в окне предпроверки — только обязательные). */
    items: CheckPresentationItem[];
    answers: Record<string, CheckPresentationValue>;
    /** Черновики блоков с подвопросами, ключ — id пункта. */
    blocks: Record<string, SurveyBlockDraft>;
    /** Черновик пункта «Желание» по id: выбор и причина. */
    desireOf: (id: string) => DesireDraft;
    /** Обязательные, на которые не ответили (подсветка после попытки отправки). */
    missingIds: string[];
    /** Идёт запись ответов в карточку клиента. */
    isSaving: boolean;
    /** Ответы не записались (полностью или частично). */
    persistError: string | null;
    setAnswer: (id: string, value: CheckPresentationValue) => void;
    setBlockText: (id: string, text: string) => void;
    setBlockSub: (id: string, index: number, text: string) => void;
    setBlockExpanded: (id: string, expanded: boolean) => void;
    /** Значение переключателя «Хочу / Не хочу»; чужое игнорируется. */
    setDesireChoice: (id: string, value: string) => void;
    setDesireReason: (id: string, reason: string) => void;
}

/**
 * Состояние формы отчёта о презентации: ответы, черновики, подсветка
 * незаполненного.
 *
 * Незаполненные обязательные пункты подсвечиваются после первой попытки
 * отправки (`showMissing`), а в окне предпроверки (`onlyRequired`) — сразу:
 * туда менеджер приходит именно за ними. Подсветка живая — гаснет, как
 * только пункт заполнили.
 */
export const usePresentationReport = (
    onlyRequired = false,
): PresentationReportView => {
    const dispatch = useAppDispatch();
    const formId = useId();
    const items = useAppSelector(
        s => s.afterPresentation.checkPresentation.items,
    );
    const answers = useAppSelector(
        s => s.afterPresentation.checkPresentation.answers,
    );
    const blocks = useAppSelector(
        s => s.afterPresentation.checkPresentation.blocks,
    );
    const desire = useAppSelector(
        s => s.afterPresentation.checkPresentation.desire,
    );
    const showMissing = useAppSelector(s => s.afterPresentation.showMissing);
    const isSaving = useAppSelector(s => s.afterPresentation.isSaving);
    const persistError = useAppSelector(s => s.afterPresentation.persistError);

    const visible = useMemo(
        () =>
            [...items]
                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                .filter(item => !onlyRequired || item.required),
        [items, onlyRequired],
    );

    return {
        fieldId: itemId => `${formId}-${itemId}`,
        items: visible,
        answers,
        blocks,
        desireOf: id => desire[id] ?? desireDraftFromValue(answers[id]),
        missingIds:
            showMissing || onlyRequired
                ? getMissingRequiredIds(visible, answers, desire)
                : [],
        isSaving,
        persistError,
        setAnswer: (id, value) =>
            dispatch(afterPresentationActions.setAnswer({ id, value })),
        setBlockText: (id, text) =>
            dispatch(afterPresentationActions.setBlockText({ id, text })),
        setBlockSub: (id, index, text) =>
            dispatch(afterPresentationActions.setBlockSub({ id, index, text })),
        setBlockExpanded: (id, expanded) =>
            dispatch(afterPresentationActions.setBlockExpanded({ id, expanded })),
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
