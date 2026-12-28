'use client';

import type { PortalViewIndicator } from '@/modules/feature/portal-view';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import type { ReportSettingsBreakdownsActions } from '../hooks/use-report-settings-breakdowns';
import { useReportSettingsIndicators } from '../hooks/use-report-settings-indicators';
import type { BreakdownsCatalog } from '../lib/report-settings-breakdown-rows';
import type {
    PlanColumnsSwitch,
    ReportSettingsIndicatorsForm,
} from '../lib/report-settings-indicators';
import { ReportSettingsBreakdownsCards } from './ReportSettingsBreakdownsCards';
import { ReportSettingsDecisionCallsCard } from './ReportSettingsDecisionCallsCard';
import { ReportSettingsDueCard } from './ReportSettingsDueCard';
import { ReportSettingsFlagCard } from './ReportSettingsFlagCard';
import { ReportSettingsLabelsCard } from './ReportSettingsLabelsCard';
import { ReportSettingsPlanColumnsCard } from './ReportSettingsPlanColumnsCard';
import { ReportSettingsSectionHead } from './ReportSettingsSectionHead';

const SECTION = REPORT_SETTINGS_TEXT.sections.indicators;

interface ReportSettingsIndicatorsSectionProps {
    /** Каталог показателей портала (options.indicators). */
    indicators: readonly PortalViewIndicator[];
    form: ReportSettingsIndicatorsForm;
    /** Справочники подколонок: каталог показателей, признаки, базовые колонки. */
    breakdownsCatalog: BreakdownsCatalog;
    /** Действия над «Просрочено (задачи)» и подколонками. */
    breakdowns: ReportSettingsBreakdownsActions;
    onLabelChange: (key: string, value: string) => void;
    onLabelReset: (key: string) => void;
    onDueChange: (enabled: boolean) => void;
    onDecisionCallsChange: (enabled: boolean) => void;
    onAirtimeChange: (enabled: boolean) => void;
    onSwitchChange: (flag: PlanColumnsSwitch, on: boolean) => void;
    onPlanColumnShown: (code: string, shown: boolean) => void;
}

/**
 * Раздел «Показатели»: свои названия показателей, показатели «К исполнению»,
 * звонки по решению отдельно, «Просрочено по задачам», подколонки по признакам,
 * разрез по типу клиента, эфирное время в объединённом отчёте и колонки
 * планов — карточками друг под другом. Своё название, набранное в первой карточке, сразу видно в подписях следующих.
 */
export const ReportSettingsIndicatorsSection = ({
    indicators,
    form,
    breakdownsCatalog,
    breakdowns,
    onLabelChange,
    onLabelReset,
    onDueChange,
    onDecisionCallsChange,
    onAirtimeChange,
    onSwitchChange,
    onPlanColumnShown,
}: ReportSettingsIndicatorsSectionProps) => {
    const view = useReportSettingsIndicators(form, indicators);
    return (
        <div className="space-y-4">
            <ReportSettingsSectionHead title={SECTION.title} description={SECTION.description} />
            <ReportSettingsLabelsCard
                groups={view.labelGroups}
                hasCatalog={view.hasCatalog}
                onChange={onLabelChange}
                onReset={onLabelReset}
            />
            <ReportSettingsDueCard enabled={form.dueEnabled} onChange={onDueChange} />
            <ReportSettingsDecisionCallsCard
                enabled={form.decisionCallsEnabled}
                onChange={onDecisionCallsChange}
            />
            <ReportSettingsBreakdownsCards
                form={form}
                catalog={breakdownsCatalog}
                actions={breakdowns}
            />
            <ReportSettingsFlagCard
                id="report-settings-airtime-merged"
                text={REPORT_SETTINGS_TEXT.airtime}
                enabled={form.airtimeMerged}
                onChange={onAirtimeChange}
            />
            <ReportSettingsPlanColumnsCard
                form={form}
                rows={view.planRows}
                hasCatalog={view.hasCatalog}
                anySwitchOn={view.anySwitchOn}
                onSwitchChange={onSwitchChange}
                onShownChange={onPlanColumnShown}
                onLabelChange={onLabelChange}
                onLabelReset={onLabelReset}
            />
        </div>
    );
};
