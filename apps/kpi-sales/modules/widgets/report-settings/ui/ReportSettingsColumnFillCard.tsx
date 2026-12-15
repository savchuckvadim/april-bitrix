'use client';

import { FilterChips, SectionCard } from '@workspace/april-ui';
import { MY_TABLE_TEXT } from '../consts/report-settings-my-table.texts';
import type { MyTableGroupView } from '../lib/report-settings-my-table';
import { ReportSettingsSubheading } from './ReportSettingsSubheading';

const T = MY_TABLE_TEXT.fill;

interface ReportSettingsColumnFillCardProps {
    groups: readonly MyTableGroupView[];
    onChange: (key: string, filled: boolean) => void;
}

/** «Заливка колонок»: отмеченные колонки подсвечиваются во всех таблицах отчёта. */
export const ReportSettingsColumnFillCard = ({
    groups,
    onChange,
}: ReportSettingsColumnFillCardProps) => {
    const anyFilled = groups.some(group =>
        group.columns.some(column => column.filled),
    );
    return (
        <SectionCard title={T.title} density="compact">
            <p className="text-xs text-muted-foreground">{T.note}</p>
            {groups.length === 0 && (
                <p className="text-sm text-muted-foreground">
                    {MY_TABLE_TEXT.noCatalog}
                </p>
            )}
            {groups.map(group => (
                <div key={group.group} className="space-y-1">
                    <ReportSettingsSubheading>
                        {MY_TABLE_TEXT.groups[group.group]}
                    </ReportSettingsSubheading>
                    <FilterChips
                        ariaLabel={`${T.choicesLabel}: ${MY_TABLE_TEXT.groups[group.group]}`}
                        items={group.columns.map(column => ({
                            id: column.key,
                            label: column.name,
                            selected: column.filled,
                        }))}
                        onToggle={key =>
                            onChange(
                                key,
                                !group.columns.some(
                                    column =>
                                        column.key === key && column.filled,
                                ),
                            )
                        }
                    />
                </div>
            ))}
            {groups.length > 0 && !anyFilled && (
                <p className="text-xs text-muted-foreground">
                    {T.noneSelected}
                </p>
            )}
        </SectionCard>
    );
};
