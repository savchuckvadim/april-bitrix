'use client';

import { useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { offerDocumentActions, selectOfferPresentation } from '@/modules/entities/offer-document';
import { describePresentation } from '../lib/presentation-view.util';

interface PresentationDraft {
    answer: boolean;
    dealId: number | null;
}

/**
 * «Сформировать» с вопросом о презентации. У сделки есть презентации — сначала
 * окно «Документы в продолжение презентации?», ответ пишется в состояние и
 * только потом запускается формирование (`run`). Презентаций нет — сразу `run`.
 *
 * Ответ живёт черновиком окна: пока окно открыто, состояние КП не меняется, и
 * блокер кнопки не мигает «выберите презентацию». В состояние ответ уходит
 * целиком на «Сформировать»; запрос (Word-thunk и PDF) читает его из стора в
 * момент формирования.
 */
export const usePresentationGate = (run: () => void) => {
    const dispatch = useAppDispatch();
    const presentation = useAppSelector(selectOfferPresentation);
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<PresentationDraft>({ answer: false, dealId: null });

    const view = useMemo(() => describePresentation({ ...presentation, ...draft }), [presentation, draft]);

    return {
        open,
        view,
        /** Нажали «Сформировать» на экране */
        start: () => {
            if (!describePresentation(presentation).visible) {
                run();
                return;
            }
            setDraft({ answer: presentation.answer, dealId: presentation.dealId });
            setOpen(true);
        },
        setOpen,
        setAnswer: (answer: boolean) => setDraft(current => ({ ...current, answer })),
        select: (value: string) => setDraft(current => ({ ...current, dealId: Number(value) || null })),
        /** «Сформировать» в окне: ответ в состояние, затем формирование */
        confirm: () => {
            if (view.missingHint) return;
            dispatch(offerDocumentActions.setPresentationAnswer(draft.answer));
            dispatch(offerDocumentActions.setPresentationDeal(draft.dealId));
            setOpen(false);
            run();
        },
    };
};

export type PresentationGateState = ReturnType<typeof usePresentationGate>;
