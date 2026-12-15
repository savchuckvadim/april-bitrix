'use client';

import { selectIsViewAs, useAppSelector } from '@/modules/app';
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
 * руководитель группы и выше; остальным — только личный раздел «Моя
 * таблица» (вид таблиц отчёта для себя). Пока настройки грузятся — скелет;
 * не загрузились — сообщение с повтором.
 */
export const ReportSettingsPage = () => {
    const settings = useReportSettingsForm();
    const { portal, canEdit } = settings;
    const { options } = portal;
    const isViewAs = useAppSelector(selectIsViewAs);

    const body = (() => {
        if (!portal.loaded) return <ReportSettingsSkeleton />;
        if (portal.loadFailed || !options) {
            return <ReportSettingsNotice kind="error" onRetry={settings.retryLoad} />;
        }
        // «Смотреть как…»: личные настройки чужие — прежнее уведомление
        if (isViewAs) return <ReportSettingsNotice kind="forbidden" />;
        // Без права менять настройки портала — только личный раздел
        if (!canEdit) {
            return (
                <div className="max-w-[1600px]">
                    <ReportSettingsMyTableSection indicators={options.indicators} editorsOnlyNote />
                </div>
            );
        }
        return <ReportSettingsForm settings={settings} options={options} />;
    })();

    return <ReportSettingsFrame>{body}</ReportSettingsFrame>;
};
