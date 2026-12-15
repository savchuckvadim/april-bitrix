'use client';

import { useAppSelector } from '@/modules/app';
import {
    PlansByDayPanel,
    PlansIndicatorsForm,
    usePlansData,
    usePlansSettings,
} from '@/modules/feature/plans';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';

const T = REPORT_SETTINGS_TEXT.sections.plans;

/**
 * Содержимое раздела «Планы». Планы по дням на портале выключены — прежняя
 * форма: показатели, названия, период и цели сотрудников в полях
 * пользователя. Включены — показатели и названия, затем нормы с историей и
 * календарь месяца с отметками дней и правками.
 */
export const ReportSettingsPlansBody = () => {
    const plans = usePlansData();
    const settings = usePlansSettings();
    const byDay = useAppSelector(state => state.plans.byDay);

    if (plans.status === 'error') {
        return <p className="text-sm text-destructive">{T.loadFailed}</p>;
    }
    if (plans.status !== 'ready') {
        return <p className="text-sm text-muted-foreground">{T.loading}</p>;
    }
    return (
        <>
            <PlansIndicatorsForm settings={settings} byDay={byDay} />
            {byDay && <PlansByDayPanel indicators={plans.indicators} />}
        </>
    );
};
