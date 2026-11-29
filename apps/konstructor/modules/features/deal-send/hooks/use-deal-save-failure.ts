'use client';

import { usePathname } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    ROUTE_KONSTRUCTOR,
    findCurrentFlowRoute,
    useFlowSurface,
} from '@/modules/shared/lib/routing';
import { dealSaveFailureView } from '../lib/deal-save-failure.util';
import { dealSendActions } from '../model/DealSendSlice';
import { saveDealInBackground } from '../model/deal-send-thunk';

/**
 * Объявление о несохранённой сделке на шаге «Документ»: текст, «Пересохранить»
 * (тот же sendDeal, что у «Далее» на «Ценах») и закрытие. Состояние живёт в
 * сторе отправки сделки, поэтому объявление переживает переходы между
 * экранами документов.
 */
export const useDealSaveFailure = () => {
    const dispatch = useAppDispatch();
    const pathname = usePathname();
    const surface = useFlowSurface();
    const failure = useAppSelector(state => state.dealSend.failure);
    const isSending = useAppSelector(state => state.dealSend.status === 'sending');
    const isDocumentStep = findCurrentFlowRoute(pathname, surface) === ROUTE_KONSTRUCTOR.DOCUMENT;

    return {
        ...dealSaveFailureView({ failure, isSending, isDocumentStep }),
        resave: () => dispatch(saveDealInBackground()),
        dismiss: () => dispatch(dealSendActions.failureDismissed()),
    };
};
