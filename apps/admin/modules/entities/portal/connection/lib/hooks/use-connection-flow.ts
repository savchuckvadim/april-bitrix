'use client';

import { useQuery } from '@tanstack/react-query';
import { CONNECTION_FLOW_KEY } from '../../consts/query-keys.const';
import { ConnectionFlowHelper } from '../api/connection-flow-helper';
import {
    isNotFoundError,
    resolveConnectionFlow,
} from '../view/connection-flow.view';

const helper = new ConnectionFlowHelper();
const MAX_RETRIES = 2;

/** Сводка подключения портала. 404 (портала нет) не повторяется. */
export const useConnectionFlow = (portalId: number) => {
    const query = useQuery({
        queryKey: [...CONNECTION_FLOW_KEY, portalId],
        queryFn: () => helper.get(portalId),
        retry: (count, error) => !isNotFoundError(error) && count < MAX_RETRIES,
    });

    return {
        ...resolveConnectionFlow({
            data: query.data,
            error: query.error,
            isLoading: query.isLoading,
        }),
        /** Домен, организация, происхождение и одобрение; нет сводки — `null`. */
        flow: query.data ?? null,
        error: query.error,
        isFetching: query.isFetching,
        refetch: () => void query.refetch(),
    };
};
