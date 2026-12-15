'use client';

import {
    useReportSettingsBreakdowns,
    type ReportSettingsBreakdownsActions,
} from '../hooks/use-report-settings-breakdowns';
import type { BreakdownsCatalog } from '../lib/report-settings-breakdown-rows';
import type { ReportSettingsIndicatorsForm } from '../lib/report-settings-indicators';
import { ReportSettingsClientTypeSplitCard } from './ReportSettingsClientTypeSplitCard';
import { ReportSettingsTagColumnsCard } from './ReportSettingsTagColumnsCard';
import { ReportSettingsTasksOverdueCard } from './ReportSettingsTasksOverdueCard';

interface ReportSettingsBreakdownsCardsProps {
    form: ReportSettingsIndicatorsForm;
    catalog: BreakdownsCatalog;
    actions: ReportSettingsBreakdownsActions;
}

/**
 * Состав колонок таблицы событий: «Просрочено по задачам», подколонки по
 * признакам и разрез по типу клиента — тремя карточками друг под другом.
 * Подколонка признака, добавленная во второй, сразу видна в третьей.
 */
export const ReportSettingsBreakdownsCards = ({
    form,
    catalog,
    actions,
}: ReportSettingsBreakdownsCardsProps) => {
    const view = useReportSettingsBreakdowns(form, catalog);
    return (
        <>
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
