'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { DbCleanupRequestDto, DbTablesOverviewDto } from '@workspace/nest-admin-api';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { DbTablesHelper } from '../api/db-tables-helper';
import { DB_TABLES_CACHE_KEY, DB_TABLES_TEXT } from '../../consts/db-tables.consts';
import { bytesLabel } from '../db-tables-format';

const helper = new DbTablesHelper();

/** Размеры таблиц базы. */
export const useDbTables = () =>
    useQuery<DbTablesOverviewDto, Error>({
        queryKey: DB_TABLES_CACHE_KEY,
        queryFn: () => helper.overview(),
        staleTime: 60_000,
    });

/** Очистка набора таблиц; после неё список перечитывается. */
export const useDbCleanup = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (request: DbCleanupRequestDto) => helper.cleanup(request),
        onSuccess: result => {
            toast.success(DB_TABLES_TEXT.cleaned, {
                description: `Освобождено ${bytesLabel(result.freedBytes)}`,
            });
            void qc.invalidateQueries({ queryKey: DB_TABLES_CACHE_KEY });
        },
        onError: error =>
            toast.error(DB_TABLES_TEXT.cleanError, {
                description: getApiErrorMessage(error),
            }),
    });
};
