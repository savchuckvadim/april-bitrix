'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import type { DigestMetricCode } from '@/modules/entities/digest/lib/digest-catalog';
import { selectDigestHiddenColumns } from '../../model/ui-settings.selectors';
import { uiSettingsActions } from '../../model/ui-settings-slice';

/**
 * Колонки таблицы дайджеста, которые пользователь скрыл: чтение и запись.
 * Хранятся в настройках пользователя (уходят на бэк вместе с остальными
 * UI-настройками), поэтому одинаковы во всех браузерах.
 */
export const useDigestHiddenColumns = () => {
    const dispatch = useAppDispatch();
    const hiddenColumns = useAppSelector(selectDigestHiddenColumns);

    const setHiddenColumns = useCallback(
        (codes: DigestMetricCode[]) => {
            dispatch(uiSettingsActions.setDigestHiddenColumns(codes));
        },
        [dispatch],
    );

    return { hiddenColumns, setHiddenColumns };
};
