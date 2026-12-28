'use client';

import { useMemo, useState } from 'react';
import { toGroupRows, useGroupMonitoring } from '@/modules/entities/pbx/group';
import { usePortal } from '@/modules/entities/portal/hooks';
import { BITRIX_GROUPS_PICK_TEXTS } from '../../../consts/setting-pick-texts.const';
import { toGroupPickItems } from '../../../lib/setting-bitrix-groups';
import { pickListStatusOf } from '../../../lib/setting-pick-list';
import type { PortalAppSettingValue } from '../../../model';
import { AppSettingPickField } from './pick-list/AppSettingPickField';

interface AppSettingBitrixGroupsFieldProps {
    portalId: number;
    /** Действующее значение: номера групп через запятую либо null. */
    value: PortalAppSettingValue;
    onChange: (value: PortalAppSettingValue) => void;
}

/** Настройка-группы: выбор из рабочих групп портала, а не ввод номеров. */
export const AppSettingBitrixGroupsField = ({
    portalId,
    value,
    onChange,
}: AppSettingBitrixGroupsFieldProps) => {
    const [requested, setRequested] = useState(false);
    const portal = usePortal(portalId);
    const groups = useGroupMonitoring(
        requested ? portal.data?.domain : undefined,
    );
    const items = useMemo(
        () => toGroupPickItems(toGroupRows(groups.data)),
        [groups.data],
    );

    return (
        <AppSettingPickField
            value={value}
            onChange={onChange}
            items={items}
            status={pickListStatusOf(
                requested,
                groups.isLoading || portal.isLoading,
                groups.isSuccess,
            )}
            texts={BITRIX_GROUPS_PICK_TEXTS}
            onOpen={() => setRequested(true)}
            onRetry={() =>
                void (portal.isSuccess ? groups.refetch() : portal.refetch())
            }
        />
    );
};
