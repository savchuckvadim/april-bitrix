'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import { selectMainRow } from '@/modules/entities/row-set';
import { selectIsPeriodSwitching } from '@/modules/entities/service-offer';
import {
    ROUTE_KONSTRUCTOR,
    useFlowFrameState,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';
import { dealSendLabel } from '../lib/deal-send-label.util';
import { isSentBuildCurrent, sendDeal } from '../model/deal-send-thunk';
import { selectIsDealUpToDate } from '../model/saved-build';
import { useDealSendStatus } from './use-deal-send-status';

/**
 * Кнопка «Сохранить / Создать сделку»: отправка полей и строк в Bitrix,
 * слепок, переход к документам. warnings — что не записалось и где поправить.
 * isDone (галочка) держится, пока сохранённая сборка совпадает с текущей:
 * правка цен, наполнения, поставщика или черновика её гасит. С переходом
 * (navigateAfter) кнопка закрыта вместе с «Документом»: ошибки в составе при
 * строгости «не пропускать». Сохранение без перехода открыто всегда.
 *
 * К документам ведём, только когда в сделку ушло то, что на экране
 * (isSentBuildCurrent): посреди правки экран не меняем, о более позднем сохранении
 * говорит эта кнопка. Ушёл на другой шаг, пока сделка создавалась, — возвращать
 * менеджера к документам тоже незачем.
 */
export const useDealSend = (options: { navigateAfter?: boolean } = {}) => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const frame = useFlowFrameState();
    const dealId = useAppSelector(state => state.app.dealId);
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const status = useAppSelector(state => state.dealSend.status);
    const phase = useAppSelector(state => state.dealSend.phase);
    // галочка: сделка сохранена и сборка с тех пор не менялась
    const isUpToDate = useAppSelector(selectIsDealUpToDate);
    const sendStatus = useDealSendStatus();
    const isPeriodSwitching = useAppSelector(selectIsPeriodSwitching);
    // сервисный отдел после сохранения остаётся на ценах (легаси), продажи — к документам
    const staysOnPrices = useAppSelector(state => state.app.department === APP_DEP.SERVICE);
    const goesToDocument = Boolean(options.navigateAfter) && !staysOnPrices;
    const isLocked =
        goesToDocument && Boolean(frame?.nextLockedSteps.includes(ROUTE_KONSTRUCTOR.DOCUMENT));

    const send = async () => {
        if (isLocked) return false;
        const step = window.location.pathname;
        const ok = await dispatch(sendDeal());
        const isSameStep = window.location.pathname === step;
        if (ok && goesToDocument && isSameStep && dispatch(isSentBuildCurrent())) nav.to(ROUTE_KONSTRUCTOR.DOCUMENT);
        return ok;
    };

    const isSending = status === 'sending';
    return {
        canSend: hasMainRow,
        /** Сохранение идёт, «Документ» закрыт (сделку с переходом туда не создаём) или открывается другой период */
        isDisabled: isSending || isLocked || isPeriodSwitching,
        label: dealSendLabel({ hasDeal: Boolean(dealId), isSending, phase }),
        isSending,
        isDone: isUpToDate,
        error: sendStatus.error,
        warnings: sendStatus.warnings,
        send,
    };
};
