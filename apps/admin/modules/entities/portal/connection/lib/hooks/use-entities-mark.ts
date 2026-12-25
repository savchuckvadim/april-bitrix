'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { CONNECTION_ERROR_TEXT } from '../../consts/connection-errors.const';
import { CONNECTION_TEXT as TEXT } from '../../consts/connection.const';
import { CONNECTION_FLOW_KEY } from '../../consts/query-keys.const';
import { ConnectionFlowHelper } from '../api/connection-flow-helper';

const helper = new ConnectionFlowHelper();

/** Отметка «поля и сущности поставлены»: сервер отвечает свежей сводкой. */
export const useEntitiesMark = (portalId: number) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (done: boolean) => helper.setEntitiesMark(portalId, done),
        onSuccess: (flow, done) => {
            qc.setQueryData([...CONNECTION_FLOW_KEY, portalId], flow);
            toast.success(done ? TEXT.entitiesMarked : TEXT.entitiesUnmarked);
        },
        onError: error =>
            toast.error(TEXT.entitiesMarkFailed, {
                description: russianApiErrorText(error, CONNECTION_ERROR_TEXT),
            }),
    });
};
