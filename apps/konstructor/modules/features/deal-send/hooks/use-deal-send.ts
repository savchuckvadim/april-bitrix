'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import { selectMainRow } from '@/modules/entities/row-set';
import { ROUTE_KONSTRUCTOR, useKonstructorNavigation } from '@/modules/shared/lib/routing';
import { dealSendLabel } from '../lib/deal-send-label.util';
import { sendDeal } from '../model/deal-send-thunk';
import { selectIsDealUpToDate } from '../model/saved-build';
import { useDealSendStatus } from './use-deal-send-status';

/**
 * Кнопка «Сохранить / Создать сделку»: отправка полей и строк в Bitrix,
 * слепок, переход к документам. warnings — что не записалось и где поправить.
 * isDone (галочка) держится, пока сохранённая сборка совпадает с текущей:
 * правка цен, наполнения, поставщика или черновика её гасит.
 */
export const useDealSend = (options: { navigateAfter?: boolean } = {}) => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    const dealId = useAppSelector(state => state.app.dealId);
    const hasMainRow = Boolean(useAppSelector(selectMainRow));
    const status = useAppSelector(state => state.dealSend.status);
    const phase = useAppSelector(state => state.dealSend.phase);
    // галочка: сделка сохранена и сборка с тех пор не менялась
    const isUpToDate = useAppSelector(selectIsDealUpToDate);
    const sendStatus = useDealSendStatus();
    // сервисный отдел после сохранения остаётся на ценах (легаси), продажи — к документам
    const staysOnPrices = useAppSelector(state => state.app.department === APP_DEP.SERVICE);

    const send = async () => {
        const ok = await dispatch(sendDeal());
        if (ok && options.navigateAfter && !staysOnPrices) nav.to(ROUTE_KONSTRUCTOR.DOCUMENT);
        return ok;
    };

    const isSending = status === 'sending';
    return {
        canSend: hasMainRow,
        label: dealSendLabel({ hasDeal: Boolean(dealId), isSending, phase }),
        isSending,
        isDone: isUpToDate,
        error: sendStatus.error,
        warnings: sendStatus.warnings,
        send,
    };
};
