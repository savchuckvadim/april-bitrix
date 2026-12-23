'use client';

import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    digestSectionsOf,
    fetchDigest,
    hasPendingSections,
} from '@/modules/entities/digest';
import { selectDigestAutoRequestKey } from '../lib/digest-auto-request.selector';

/**
 * Загрузка дайджеста: запрос уходит при смене дня или выборки сотрудников,
 * но не раньше применения сохранённого фильтра (см.
 * selectDigestAutoRequestKey); thunk-гард не даёт дублей по requestKey.
 * «Пересчитать» — forceRefresh того же ключа.
 */
export const useDigestReport = () => {
    const dispatch = useAppDispatch();
    const { status, data, error } = useAppSelector(state => state.digest);
    const requestKey = useAppSelector(selectDigestAutoRequestKey);

    useEffect(() => {
        if (requestKey) dispatch(fetchDigest());
    }, [dispatch, requestKey]);

    // До применения фильтра пересчитывать нечего: запрос по выбору по
    // умолчанию тут же устарел бы.
    const refresh = useCallback(() => {
        if (requestKey) dispatch(fetchDigest({ forceRefresh: true }));
    }, [dispatch, requestKey]);

    return {
        status,
        data,
        error,
        refresh,
        isLoading: status === 'loading' || status === 'idle',
        isQueued: status === 'queued',
        isError: status === 'error',
        /** На экране не все разделы: часть дайджеста ещё считается. */
        partsPending: !!data && hasPendingSections(digestSectionsOf(data)),
    };
};
