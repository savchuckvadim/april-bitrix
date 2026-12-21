'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { KpiSheetPeriod, KpiSheetWriteRequest } from '../../model';
import { KpiSheetHelper } from '../api/kpi-sheet-helper';

const helper = new KpiSheetHelper();

export const KPI_SHEET_STATUS_KEY = ['kpi-sheet-status'] as const;
export const KPI_SHEET_LIST_KEY = ['kpi-sheet-list'] as const;

/**
 * Состояние записи портала за период: настройки, ключ, дни (только база
 * и файл ключа — к Google не ходит). `pollMs` — перечитывать, пока идёт
 * поставленная запись.
 */
export const useKpiSheetStatus = (
    period: KpiSheetPeriod,
    pollMs: number | false = false,
) =>
    useQuery({
        queryKey: [
            ...KPI_SHEET_STATUS_KEY,
            period.domain,
            period.from,
            period.to,
        ],
        queryFn: () => helper.status(period),
        enabled: !!period.domain,
        retry: false,
        refetchInterval: pollMs,
        // Смена месяца не стирает карточку (и ответ последней кнопки) до
        // ответа сервера; чужой портал прошлым ответом не подменяется.
        placeholderData: previous =>
            previous?.domain === period.domain ? previous : undefined,
    });

/** Порталы с таблицами: последняя записанная дата и ошибки записи за 31 день. */
export const useKpiSheetList = () =>
    useQuery({
        queryKey: KPI_SHEET_LIST_KEY,
        queryFn: () => helper.list(),
        retry: false,
        staleTime: 30_000,
    });

/** «Проверить доступ»: синхронно, итог — в ответе (ошибка Google — не исключение). */
export const useKpiSheetCheck = () =>
    useMutation({
        mutationFn: (domain: string) => helper.check(domain),
    });

/** «Записать сейчас»: ставит запись в очередь; состояние и список перечитываются. */
export const useKpiSheetWrite = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (request: KpiSheetWriteRequest) => helper.write(request),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KPI_SHEET_STATUS_KEY });
            void qc.invalidateQueries({ queryKey: KPI_SHEET_LIST_KEY });
        },
    });
};
