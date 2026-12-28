'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { toAlertLevel, type AlertGroup } from '@/modules/entities/composition';
// прямыми путями: баррель редактора тянет весь его UI
import {
    selectCompositionView,
    selectPortalAlertLevels,
} from '@/modules/features/composition-editor/model/CompositionViewSlice';
import { updateCompositionView } from '@/modules/features/composition-editor/model/CompositionViewThunk';
import { ALERT_GROUP_TEXTS, describeAlertGroup } from '../lib/alert-settings.util';

/**
 * Личная строгость предупреждений: по группе «Наполнение» и «Legal Tech».
 * Хранится вместе с видом наполнения за сотрудником и действует вместо
 * портальной; «Как на портале» личный выбор снимает.
 */
export const useAlertSettings = () => {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const personal = useAppSelector(state => selectCompositionView(state).alerts);
    const portal = useAppSelector(selectPortalAlertLevels);
    const serviceDepartment = useAppSelector(state => Boolean(state.rowSet.context.serviceDepartment));

    const groups = useMemo(
        () =>
            ALERT_GROUP_TEXTS.map(group =>
                describeAlertGroup(group, personal[group.code], portal[group.code], serviceDepartment),
            ),
        [personal, portal, serviceDepartment],
    );

    return {
        groups,
        setLevel: (group: AlertGroup, value: string) =>
            void dispatch(updateCompositionView({ alerts: { ...personal, [group]: toAlertLevel(value) } })),
        back: () => router.back(),
    };
};
