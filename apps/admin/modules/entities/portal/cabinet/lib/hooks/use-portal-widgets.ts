'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
    formatSettingList,
    PORTAL_APP_CODE,
    useSavePortalAppSettings,
} from '@/modules/entities/portal/app-settings';
import { CABINET_CARD_KEY } from '../../consts/query-keys.const';
import { PORTAL_WIDGETS_SETTING } from '../../consts/portal-widgets.const';
import {
    hasChange,
    toggleWidget,
    widgetsChange,
    type WidgetChoiceGroup,
} from '../view/portal-widgets.view';
import { useRefreshCabinetWidgets } from './use-cabinet';

interface PortalWidgetsInput {
    portalId: number;
    /** Сохранённый список портала. */
    saved: readonly string[];
    /** Приложение стоит — виджеты можно ставить. */
    installed: boolean;
    groups: readonly WidgetChoiceGroup[];
}

/**
 * Выбор виджетов портала: черновик поверх сохранённого списка. «Применить» —
 * сохранить список в настройках портала и сразу поставить виджеты; пустой
 * список или нет приложения — только сохранить.
 */
export const usePortalWidgets = ({
    portalId,
    saved,
    installed,
    groups,
}: PortalWidgetsInput) => {
    const qc = useQueryClient();
    const save = useSavePortalAppSettings();
    const refresh = useRefreshCabinetWidgets(portalId);
    const [draft, setDraft] = useState<string[] | null>(null);

    const codes = draft ?? saved;
    const change = widgetsChange(saved, codes);
    const changed = hasChange(change);
    const canRefresh = installed && codes.length > 0;

    const apply = () => {
        if (!changed) {
            refresh.mutate(false);
            return;
        }
        save.mutate(
            {
                portalId,
                appCode: PORTAL_APP_CODE.portal,
                values: { [PORTAL_WIDGETS_SETTING]: formatSettingList(codes) },
            },
            {
                onSuccess: () => {
                    void qc.invalidateQueries({
                        queryKey: [...CABINET_CARD_KEY, portalId],
                    });
                    if (canRefresh) refresh.mutate(false);
                },
            },
        );
    };

    return {
        codes,
        change,
        changed,
        canRefresh,
        isPending: save.isPending || refresh.isPending,
        toggle: (code: string, picked: boolean) =>
            setDraft(toggleWidget(groups, codes, code, picked)),
        apply,
        reinstall: () => refresh.mutate(true),
    };
};

export type PortalWidgetsState = ReturnType<typeof usePortalWidgets>;
