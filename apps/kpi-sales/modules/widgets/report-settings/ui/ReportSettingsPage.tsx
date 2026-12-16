'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { selectIsViewAs, useAccess, useAppSelector } from '@/modules/app';
import { EAccessFeature } from '@/modules/shared/access';
// Прямой путь, не index фичи: нужен только параметр адреса.
import { REPORT_SETTINGS_SECTION_PARAM } from '@/modules/feature/portal-view/lib/report-settings-nav';
import {
    availableReportSettingsSections,
    initialReportSettingsSection,
} from '../lib/report-settings-sections';
import { useReportSettingsForm } from '../hooks/use-report-settings-form';
import { ReportSettingsForm } from './ReportSettingsForm';
import { ReportSettingsFrame } from './ReportSettingsFrame';
import { ReportSettingsMyTableSection } from './ReportSettingsMyTableSection';
import { ReportSettingsNotice } from './ReportSettingsNotice';
import { ReportSettingsSkeleton } from './ReportSettingsSkeleton';

/**
 * «Настройки отчёта» — отдельная страница приложения на всю ширину, без
 * обвязки отчёта: настройки вида отчёта и списка разборов для ВСЕХ сотрудников
 * портала, по разделам (ReportSettingsForm). Сверху облегчённая шапка со
 * стрелкой «назад» и ряд вкладок (ReportSettingsFrame). Менять может
 * руководитель группы и выше; «Планы» — только с правом настройки планов
 * (PLANS_CONFIGURE, как кнопка «Планы» в шапке отчёта — она ведёт сюда с
 * разделом в адресе); остальным — только личный раздел «Моя таблица» (вид
 * таблиц отчёта для себя). Пока настройки грузятся — скелет; не
 * загрузились — сообщение с повтором.
 */
export const ReportSettingsPage = () => {
    const settings = useReportSettingsForm();
    const { portal, canEdit, canEditTableView } = settings;
    const { options } = portal;
    const isViewAs = useAppSelector(selectIsViewAs);
    const requested = useSearchParams().get(REPORT_SETTINGS_SECTION_PARAM);
    const canConfigurePlans = useAccess(EAccessFeature.PLANS_CONFIGURE);
    const sections = useMemo(
        () =>
            availableReportSettingsSections({
                canEditPortal: canEdit,
                canConfigurePlans,
                canEditTableView,
            }),
        [canEdit, canConfigurePlans, canEditTableView],
    );

    const body = (() => {
        if (!portal.loaded) return <ReportSettingsSkeleton />;
        if (portal.loadFailed || !options) {
            return <ReportSettingsNotice kind="error" onRetry={settings.retryLoad} />;
        }
        // «Смотреть как…»: личные настройки чужие — прежнее уведомление
        if (isViewAs) return <ReportSettingsNotice kind="forbidden" />;
        // Без права менять настройки отчёта (и планы) — только личный раздел
        if (!canEdit && !canConfigurePlans) {
            return (
                <div className="max-w-[1600px]">
                    <ReportSettingsMyTableSection indicators={options.indicators} editorsOnlyNote />
                </div>
            );
        }
        return (
            <ReportSettingsForm
                settings={settings}
                options={options}
                sections={sections}
                initialSection={initialReportSettingsSection(requested, sections)}
            />
        );
    })();

    return <ReportSettingsFrame>{body}</ReportSettingsFrame>;
};
