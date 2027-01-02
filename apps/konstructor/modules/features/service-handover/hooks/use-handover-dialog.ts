'use client';

import { useCallback, useEffect, useReducer, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { loadHandover, sendHandover, type HandoverResult } from '@/modules/entities/service-handover';
import { selectSupplyRpaId, selectSupplyRpaSearch } from '@/modules/entities/supply-report-document';
import { handoverBlocker, openRpaWarning } from '../lib/handover-view.util';
import { handoverDialogReducer, INITIAL_HANDOVER_STATE } from '../model/handover-dialog.reducer';
import type { HandoverForm } from '../model/types';

/**
 * Окно передачи: данные грузятся при открытии, отправка идёт по факту ответа.
 * Ключ операции один на открытое окно: после обрыва связи «Передать» можно
 * нажать ещё раз, даже поправив поля, второй сделки не появится.
 */
export const useHandoverDialog = (reportFile: string, onDone: (result: HandoverResult) => void) => {
    const dispatch = useAppDispatch();
    const [state, update] = useReducer(handoverDialogReducer, INITIAL_HANDOVER_STATE);
    const [operationId] = useState(() => crypto.randomUUID());
    const isDealSaving = useAppSelector(current => current.dealSend.status === 'sending');
    const rpaId = useAppSelector(selectSupplyRpaId);
    const rpaSearch = useAppSelector(selectSupplyRpaSearch);

    const load = useCallback(async () => {
        update({ type: 'load' });
        const outcome = await dispatch(loadHandover());
        update(
            outcome.ok
                ? { type: 'loaded', prepared: outcome.data }
                : { type: 'loadFailed', error: outcome.error },
        );
    }, [dispatch]);

    useEffect(() => {
        void load();
    }, [load]);

    const blocker = state.phase === 'form' ? handoverBlocker(state.form, isDealSaving) : null;

    const send = async () => {
        if (state.phase !== 'form' || blocker || !state.form.manager) return;
        const { form, prepared } = state;
        update({ type: 'send' });
        const outcome = await dispatch(
            sendHandover({
                reportFile,
                operationId,
                registrationList: form.registrationList,
                armIds: form.armIds,
                managerId: state.form.manager.id,
                mode: form.mode,
                knownServiceDealId: prepared.existingServiceDeal?.id ?? null,
            }),
        );
        if (!outcome.ok) {
            update({ type: 'sendFailed', error: outcome.error });
            return;
        }
        update({ type: 'sent', result: outcome.data });
        onDone(outcome.data);
    };

    return {
        state,
        blocker,
        rpaWarning: openRpaWarning(rpaId, rpaSearch),
        change: (patch: Partial<HandoverForm>) => update({ type: 'change', patch }),
        reload: () => void load(),
        send: () => void send(),
    };
};
