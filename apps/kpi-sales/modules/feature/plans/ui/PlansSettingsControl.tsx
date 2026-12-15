'use client';

import React from 'react';
import { Target } from 'lucide-react';
import { HeaderAction } from '@/modules/shared';
// Прямой путь, не index фичи: нужен только признак права (без форм настроек).
import { useCanEditPortalView } from '@/modules/feature/portal-view/hooks/use-portal-view';
// Прямой путь, не index фичи: нужен только адрес страницы настроек.
import { reportSettingsHref } from '@/modules/feature/portal-view/lib/report-settings-nav';
import { PLANS_SETTINGS_SECTION } from '../lib/plans.data';

/**
 * Кнопка «Планы» в хедере отчёта: ведёт в раздел «Планы» «Настроек
 * отчёта». Видна тому, кто меняет настройки отчёта (руководитель группы и
 * выше, не «Смотреть как…») — он же меняет планы. Кнопка — иконка,
 * название в подсказке.
 */
export const PlansSettingsControl: React.FC = () => {
    const canEdit = useCanEditPortalView();
    if (!canEdit) return null;

    return (
        <HeaderAction
            icon={Target}
            label="Планы"
            hint="Плановые показатели — в «Настройках отчёта»"
            href={reportSettingsHref('report', PLANS_SETTINGS_SECTION)}
        />
    );
};
