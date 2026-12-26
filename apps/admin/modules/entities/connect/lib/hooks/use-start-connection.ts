'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    CONNECTION_BOARD_KEY,
    CONNECTION_FLOW_KEY,
} from '@/modules/entities/portal/connection/consts/query-keys.const';
import { PEOPLE_KEY } from '@/modules/entities/portal/people/consts/query-keys.const';
import type {
    StartConnectionPayload,
    StartConnectionResult,
} from '../../model';
import { ConnectHelper } from '../api/connect-helper';

const helper = new ConnectHelper();

type QueryKeys = ReadonlyArray<readonly string[]>;

/** Сводки шагов: на доске и в мастере. */
const STEP_KEYS: QueryKeys = [CONNECTION_BOARD_KEY, CONNECTION_FLOW_KEY];

/** Что меняется, когда появились организация, портал и владелец. */
const STALE_KEYS: QueryKeys = [
    ...STEP_KEYS,
    PEOPLE_KEY,
    ['clients'],
    ['client-overview'],
    ['portals'],
    ['portal-cabinet'],
];

/**
 * Завести организацию, портал и владельца. Итог и ошибку показывает форма —
 * без тоста: в итоге ссылка, которую ещё нужно скопировать.
 */
export const useStartConnection = (
    onStarted: (result: StartConnectionResult) => void,
) => {
    const qc = useQueryClient();
    const reload = (keys: QueryKeys) =>
        keys.forEach(queryKey => void qc.invalidateQueries({ queryKey }));

    return useMutation({
        mutationFn: (payload: StartConnectionPayload) =>
            helper.start(payload),
        onSuccess: result => {
            reload(STALE_KEYS);
            onStarted(result);
        },
        // Споткнуться сервер может и на владельце, когда организация с
        // порталом уже сохранены. Карточку портала не перечитываем: форма
        // ушла бы с экрана вместе с причиной отказа.
        onError: () => reload(STEP_KEYS),
    });
};
