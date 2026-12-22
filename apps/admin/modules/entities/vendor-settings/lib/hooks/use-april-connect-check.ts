'use client';

import { useCallback, useMemo, useRef } from 'react';
import {
    aprilConnectReportView,
    checkRequestErrorMessage,
    type AprilConnectReportView,
} from '../view/april-connect-check.util';
import { useCheckAprilConnect } from './use-vendor-settings';

export interface AprilConnectCheckState {
    /** Запустить проверку; пока идёт прежняя, повтор игнорируется. */
    run: () => void;
    isPending: boolean;
    /** Отчёт последней проверки; null — проверки не было или идёт новая. */
    report: AprilConnectReportView | null;
    /** Сбой самого запроса по-русски; null — запрос прошёл. */
    error: string | null;
}

/**
 * Кнопка «Проверить связь» с сервером оплат: запуск, состояние и готовый к
 * показу отчёт. Повторный клик до ответа не шлёт второй запрос, даже если
 * кнопка ещё не успела стать неактивной.
 */
export function useAprilConnectCheck(): AprilConnectCheckState {
    const check = useCheckAprilConnect();
    const inFlight = useRef(false);
    const { mutate } = check;

    const run = useCallback(() => {
        if (inFlight.current) return;
        inFlight.current = true;
        mutate(undefined, {
            onSettled: () => {
                inFlight.current = false;
            },
        });
    }, [mutate]);

    const report = useMemo(
        () => (check.data ? aprilConnectReportView(check.data) : null),
        [check.data],
    );

    return {
        run,
        isPending: check.isPending,
        report,
        error: check.isError ? checkRequestErrorMessage(check.error) : null,
    };
}
