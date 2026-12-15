'use client';

import { useAppSelector } from '@/modules/app';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import { ReportSettingsPlansBody } from './ReportSettingsPlansBody';
import { ReportSettingsSectionHead } from './ReportSettingsSectionHead';

const T = REPORT_SETTINGS_TEXT.sections.plans;

/**
 * Раздел «Планы» (бывшее окно «Плановые показатели»). Содержимое
 * рисуется, когда структура отделов загружена: цели и календарь — по её
 * сотрудникам.
 */
export const ReportSettingsPlansSection = () => {
    const departmentReady = useAppSelector(
        state => state.department.status === 'ready',
    );
    return (
        <div className="space-y-4">
            <ReportSettingsSectionHead
                title={T.title}
                description={T.description}
            />
            {departmentReady ? (
                <ReportSettingsPlansBody />
            ) : (
                <p className="text-sm text-muted-foreground">{T.loading}</p>
            )}
        </div>
    );
};
