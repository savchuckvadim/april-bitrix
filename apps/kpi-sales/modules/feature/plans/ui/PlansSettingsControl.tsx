'use client';

import React from 'react';
import { Target } from 'lucide-react';
import { useAccess } from '@/modules/app';
import { HeaderAction } from '@/modules/shared';
import { EAccessFeature } from '@/modules/shared/access';
// Прямой путь, не index фичи: нужен только адрес страницы настроек.
import { reportSettingsHref } from '@/modules/feature/portal-view/lib/report-settings-nav';
import { PLANS_SETTINGS_SECTION } from '../lib/plans.data';

/**
 * Кнопка «Планы» в хедере отчёта (только PLANS_CONFIGURE — руководители
 * ОП/ЦУП и суперпользователь, как на проде): ведёт в раздел «Планы»
 * «Настроек отчёта». Кнопка — иконка, название в подсказке.
 */
export const PlansSettingsControl: React.FC = () => {
    const canConfigure = useAccess(EAccessFeature.PLANS_CONFIGURE);
    if (!canConfigure) return null;

    return (
        <HeaderAction
            icon={Target}
            label="Планы"
            hint="Плановые показатели — в «Настройках отчёта»"
            href={reportSettingsHref('report', PLANS_SETTINGS_SECTION)}
        />
    );
};
