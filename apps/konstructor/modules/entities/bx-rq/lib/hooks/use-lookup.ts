'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '@/modules/app/lib/hooks/app';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { appSettingsActions, selectRequisitesLookupEnabled } from '@/modules/entities/app-settings';
import { parseLookupError, type RqLookupFailure } from '../rq-lookup.util';

export type RqLookupStatus = 'idle' | 'loading' | 'done' | 'error';

/** Поиск включён настройкой портала и не отключён ответом сервера. */
export const useRqLookupEnabled = (): boolean => useAppSelector(selectRequisitesLookupEnabled);

interface LookupState<T> {
    status: RqLookupStatus;
    result: T;
    failure: RqLookupFailure | null;
}

/**
 * Общая часть поиска: запрос по нажатию, статус, ошибка. Ответ, пришедший
 * после нового нажатия или сброса, отбрасывается. Отказ «поиск выключен»
 * убирает кнопки до перезагрузки. Сбой поиска ничего не блокирует: ввод и
 * сохранение реквизита от него не зависят.
 */
export const useLookup = <T>(empty: T) => {
    const dispatch = useAppDispatch();
    const { domain } = useApp();
    const [state, setState] = useState<LookupState<T>>({ status: 'idle', result: empty, failure: null });
    const ticket = useRef(0);
    // окно закрыто: ответ, который ещё в пути, никому не нужен и в чужой черновик не попадёт
    useEffect(
        () => () => {
            ticket.current += 1;
        },
        [],
    );

    const run = useCallback(
        async (request: (domain: string) => Promise<T>): Promise<T | null> => {
            const mine = ++ticket.current;
            setState({ status: 'loading', result: empty, failure: null });
            try {
                const result = await request(domain);
                if (mine !== ticket.current) return null;
                setState({ status: 'done', result, failure: null });
                return result;
            } catch (error) {
                if (mine !== ticket.current) return null;
                const failure = parseLookupError(error);
                if (failure.disabled) dispatch(appSettingsActions.requisitesLookupDisabled());
                setState({ status: 'error', result: empty, failure });
                return null;
            }
        },
        [domain, dispatch, empty],
    );

    const reset = useCallback(() => {
        ticket.current += 1;
        setState({ status: 'idle', result: empty, failure: null });
    }, [empty]);

    return { ...state, run, reset };
};
