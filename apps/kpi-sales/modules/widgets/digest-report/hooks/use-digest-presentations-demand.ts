'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    digestActions,
    needsDigestPresentations,
    requestDigestPresentations,
} from '@/modules/entities/digest';
import { isDigestPresentationsTab } from '../lib/digest-tab-sections';
import type { DigestTabKey } from '../lib/digest-tabs';

/**
 * Презентации по требованию: открытая подвкладка «Презентации»/«Продажи»
 * (кликом или прямой ссылкой `?dt=`) отмечается в сторе — запросы дайджеста
 * уходят с `now`, день запоминается для автообновления (смена дня с
 * открытой вкладкой — тоже). На экране они отложены (ответ ушёл раньше или
 * пришёл итог чужой задачи `onDemand`, в том числе когда с подвкладки уже
 * ушли, а день её помнит) — тот же запрос с `now`.
 */
export const useDigestPresentationsDemand = (tab: DigestTabKey) => {
    const dispatch = useAppDispatch();
    const open = isDigestPresentationsTab(tab);
    const date = useAppSelector(state => state.digest.date);
    const needed = useAppSelector(state => needsDigestPresentations(state.digest));

    useEffect(() => {
        dispatch(digestActions.presentationsTabChanged(open));
    }, [dispatch, open, date]);

    useEffect(() => {
        if (needed) dispatch(requestDigestPresentations());
    }, [dispatch, needed]);
};
