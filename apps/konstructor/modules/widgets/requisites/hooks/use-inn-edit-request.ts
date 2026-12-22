'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { bxrqActions, openCurrentBaseEdit, takeInnEditRequest } from '@/modules/entities/bx-rq';
import { useClientType } from '@/modules/entities/deal';
import { selectRqFromInnOffer } from '@/modules/features/rq-from-inn';
import { resolveInnEditAction } from '../lib/inn-edit-action.util';

/**
 * Нажатие на ИНН в шапке (с любого экрана, и с этого тоже) ведёт в правку:
 * текущий реквизит — его окно; реквизитов нет, а ИНН в компании есть —
 * «Создать реквизиты по ИНН»; иначе — новый реквизит. Запрос шапки ждёт
 * загрузки реквизитов и снимается одним действием, поэтому исполняется ровно
 * один раз, а следующее нажатие ставит новый.
 */
export const useInnEditRequest = (startFromInn: () => void) => {
    const dispatch = useAppDispatch();
    const { resolved } = useClientType();
    const requested = useAppSelector(state => state.bxrq.innEditRequested);
    const settled = useAppSelector(state => state.bxrq.isFetched && !state.bxrq.isLoading);
    const action = useAppSelector(state =>
        resolveInnEditAction({
            hasBundle: state.bxrq.rqs !== null,
            hasSavedCurrent: (state.bxrq.current.item?.bx_id ?? 0) > 0,
            canCreateFromInn: selectRqFromInnOffer(state) !== null,
        }),
    );

    useEffect(() => {
        if (!requested || !settled || !dispatch(takeInnEditRequest())) return;
        if (action === 'edit-current') dispatch(openCurrentBaseEdit(resolved));
        if (action === 'from-inn') startFromInn();
        if (action === 'new') dispatch(bxrqActions.startNewRecord({ clientType: resolved }));
    }, [requested, settled, action, resolved, startFromInn, dispatch]);
};
