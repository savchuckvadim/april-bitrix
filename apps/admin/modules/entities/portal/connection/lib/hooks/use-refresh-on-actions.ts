'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FEATURES_KEY } from '@/modules/entities/portal/features/consts/query-keys.const';
import {
    CONNECTION_BOARD_KEY,
    CONNECTION_FLOW_KEY,
} from '../../consts/query-keys.const';

/**
 * После любого удачного действия на странице мастера перечитывает сводку
 * шагов и сводку возможностей. Действия живут в чужих блоках (кабинет,
 * ключи, заявки) и о мастере не знают, поэтому он слушает общий список
 * мутаций, а не каждую кнопку отдельно.
 */
export const useRefreshOnActions = (portalId: number): void => {
    const qc = useQueryClient();

    useEffect(
        () =>
            qc.getMutationCache().subscribe(event => {
                if (event.type !== 'updated') return;
                if (event.action.type !== 'success') return;
                void qc.invalidateQueries({
                    queryKey: [...CONNECTION_FLOW_KEY, portalId],
                });
                void qc.invalidateQueries({ queryKey: CONNECTION_BOARD_KEY });
                void qc.invalidateQueries({
                    queryKey: [...FEATURES_KEY, portalId],
                });
            }),
        [qc, portalId],
    );
};
