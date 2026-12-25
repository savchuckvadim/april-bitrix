'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
    CONNECTION_BOARD_KEY,
    CONNECTION_FLOW_KEY,
} from '@/modules/entities/portal/connection/consts/query-keys.const';
import type {
    StartConnectionPayload,
    StartConnectionResult,
} from '../../model';
import { ConnectHelper } from '../api/connect-helper';
import { startResultText } from '../start-form';

const helper = new ConnectHelper();

/** Что меняется, когда появились организация и портал. */
const STALE_KEYS: ReadonlyArray<readonly string[]> = [
    CONNECTION_BOARD_KEY,
    CONNECTION_FLOW_KEY,
    ['clients'],
    ['client-overview'],
    ['portals'],
    ['portal-cabinet'],
];

/** Начать подключение. Ошибку показывает форма рядом с полем, без тоста. */
export const useStartConnection = (
    onStarted: (result: StartConnectionResult) => void,
) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: StartConnectionPayload) =>
            helper.start(payload),
        onSuccess: result => {
            const { title, description } = startResultText(result);
            toast.success(title, { description });
            STALE_KEYS.forEach(
                queryKey => void qc.invalidateQueries({ queryKey }),
            );
            onStarted(result);
        },
    });
};
