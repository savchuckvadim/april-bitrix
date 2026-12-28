'use client';

import { SectionCard } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import { DEFAULT_COLUMNS_TEXT as T } from '../consts/report-settings-default-columns.texts';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';
import type { ReportSettingsDefaultColumnsActions } from '../hooks/use-report-settings-default-columns';
import type { DefaultColumnRowView } from '../lib/report-settings-default-columns';
import { formatSettingsDate } from '../lib/report-settings-format';
import { ReportSettingsApplyColumnsButton } from './ReportSettingsApplyColumnsButton';
import { ReportSettingsSwitchRow } from './ReportSettingsSwitchRow';

interface ReportSettingsDefaultColumnsCardProps {
    /** Колонки портала; пусто — каталог показателей не прочитан. */
    rows: readonly DefaultColumnRowView[];
    actions: ReportSettingsDefaultColumnsActions;
    /** Когда набор последний раз применили всем (ISO). */
    appliedAt: string | null;
    saving: boolean;
}

/**
 * «Колонки по умолчанию»: какие показатели видят сотрудники, которые не
 * выбирали их сами, и «Применить всем» — показать набор и остальным.
 */
export const ReportSettingsDefaultColumnsCard = ({
    rows,
    actions,
    appliedAt,
    saving,
}: ReportSettingsDefaultColumnsCardProps) => {
    const shown = rows.filter(row => row.shown).length;
    const isAll = shown === rows.length;
    const appliedDate = formatSettingsDate(appliedAt);
    return (
        <SectionCard title={T.title} density="compact">
            <p className="text-xs text-muted-foreground">{T.note}</p>
            {rows.length ? (
                <div className="space-y-3">
                    <p className="text-sm">
                        {isAll ? T.allShown : T.someShown(shown, rows.length)}
                    </p>
                    <div className="grid gap-x-6 sm:grid-cols-2">
                        {rows.map(row => (
                            <ReportSettingsSwitchRow
                                key={row.code}
                                id={`report-settings-default-column-${row.code}`}
                                label={row.name}
                                checked={row.shown}
                                disabled={row.locked}
                                hint={row.locked ? T.keepOne : undefined}
                                onChange={next => actions.setShown(row.code, next)}
                            />
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <ReportSettingsApplyColumnsButton
                            disabled={saving}
                            onConfirm={actions.applyToAll}
                        />
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={isAll || saving}
                            onClick={actions.showAll}
                        >
                            {T.showAll}
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {T.applyNote}
                        {appliedDate && ` ${T.appliedAt(appliedDate)}`}
                    </p>
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">
                    {REPORT_SETTINGS_TEXT.labels.noCatalog}
                </p>
            )}
        </SectionCard>
    );
};
