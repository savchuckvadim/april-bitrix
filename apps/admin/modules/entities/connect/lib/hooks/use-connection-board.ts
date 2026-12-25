'use client';

import { useQuery } from '@tanstack/react-query';
import { CONNECTION_BOARD_KEY } from '@/modules/entities/portal/connection/consts/query-keys.const';
import { ConnectHelper } from '../api/connect-helper';

const helper = new ConnectHelper();

/** Доска подключений: все порталы с шагами и клиенты без портала. */
export const useConnectionBoard = () =>
    useQuery({
        queryKey: CONNECTION_BOARD_KEY,
        queryFn: () => helper.board(),
        // Сводка собирается по всем порталам сразу: одного повтора хватит.
        retry: 1,
    });
