'use client';

import { useQuery } from '@tanstack/react-query';
import { ConnectionFlowHelper } from '../api/connection-flow-helper';
import { isNotFoundError, resolveConnectionFlow } from '../view/connection-flow.view';

const helper = new ConnectionFlowHelper();
const KEY = ['portal-connection-flow'] as const;
const MAX_RETRIES = 2;

/**
 * Шаги подключения портала со статусами. 404 (сервер не обновлён) не
 * повторяется: страница сразу показывает шаги по умолчанию.
 */
export const useConnectionFlow = (portalId: number) => {
    const query = useQuery({
        queryKey: [...KEY, portalId],
        queryFn: () => helper.get(portalId),
        retry: (count, error) => !isNotFoundError(error) && count < MAX_RETRIES,
    });

    return {
        ...resolveConnectionFlow({
            data: query.data,
            error: query.error,
            isLoading: query.isLoading,
        }),
        error: query.error,
        isFetching: query.isFetching,
        refetch: () => void query.refetch(),
    };
};
