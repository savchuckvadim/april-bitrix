'use client';

import {
    useReportSettingsBreakdowns,
    type ReportSettingsBreakdownsActions,
} from '../hooks/use-report-settings-breakdowns';
import type { BreakdownsCatalog } from '../lib/report-settings-breakdown-rows';
import type { ReportSettingsIndicatorsForm } from '../lib/report-settings-indicators';
import { ReportSettingsClientTypeSplitCard } from './ReportSettingsClientTypeSplitCard';
import { ReportSettingsSentToDecisionCard } from './ReportSettingsSentToDecisionCard';
import { ReportSettingsTagColumnsCard } from './ReportSettingsTagColumnsCard';
import { ReportSettingsTakenToWorkCard } from './ReportSettingsTakenToWorkCard';
import { ReportSettingsTasksOverdueCard } from './ReportSettingsTasksOverdueCard';

interface ReportSettingsBreakdownsCardsProps {
    form: ReportSettingsIndicatorsForm;
    catalog: BreakdownsCatalog;
    actions: ReportSettingsBreakdownsActions;
}

/**
 * Состав колонок таблицы событий: «Взято в работу», «На решение»,
 * «Просрочено по задачам», подколонки по признакам и разрез по типу
 * клиента — карточками друг под другом (колонки первых трёх — в конце
 * таблицы в том же порядке). Подколонка признака, добавленная в
 * подколонках, сразу видна в разрезе.
 */
export const ReportSettingsBreakdownsCards = ({
    form,
    catalog,
    actions,
}: ReportSettingsBreakdownsCardsProps) => {
    const view = useReportSettingsBreakdowns(form, catalog);
    return (
        <>
            <ReportSettingsTakenToWorkCard
                enabled={form.takenToWorkEnabled}
                onChange={actions.setTakenToWorkEnabled}
                commerceTypes={form.takenToWorkCommerceTypes}
                onCommerceTypeChange={actions.setCommerceType}
            />
            <ReportSettingsSentToDecisionCard
                enabled={form.sentToDecisionEnabled}
                onChange={actions.setSentToDecisionEnabled}
            />
            <ReportSettingsTasksOverdueCard
                enabled={form.tasksOverdueEnabled}
                onChange={actions.setTasksOverdueEnabled}
            />
            <ReportSettingsTagColumnsCard
                rows={view.tagRows}
                canAdd={view.canAddTag}
                onAdd={actions.addTagColumn}
                onRemove={actions.removeTagColumn}
                onTagChange={actions.changeTagColumnTag}
                onIndicatorChange={actions.setTagIndicator}
            />
            <ReportSettingsClientTypeSplitCard
                choices={view.splitChoices}
                onChange={actions.setClientTypeSplit}
                commerceMerge={form.clientTypeCommerceMerge}
                onCommerceMergeChange={actions.setClientTypeCommerceMerge}
            />
        </>
    );
};
