'use client';

import { SectionCard } from '@workspace/april-ui';
import type { ReportColumnIconCode } from '@/modules/feature/report-table-view';
import { MY_TABLE_TEXT } from '../consts/report-settings-my-table.texts';
import type { MyTableGroupView } from '../lib/report-settings-my-table';
import { ReportSettingsColumnIconRow } from './ReportSettingsColumnIconRow';
import { ReportSettingsSubheading } from './ReportSettingsSubheading';

const T = MY_TABLE_TEXT.icons;

interface ReportSettingsColumnIconsCardProps {
    groups: readonly MyTableGroupView[];
    /** Выбран вид шапки «Иконки» — иначе пометка, что иконки пока не видны. */
    iconsShown: boolean;
    onChange: (key: string, icon: ReportColumnIconCode | null) => void;
}

/** «Иконки показателей»: по группам, у каждого показателя — выбор иконки. */
export const ReportSettingsColumnIconsCard = ({
    groups,
    iconsShown,
    onChange,
}: ReportSettingsColumnIconsCardProps) => (
    <SectionCard title={T.title} density="compact">
        <p className="text-xs text-muted-foreground">{T.note}</p>
        {!iconsShown && (
            <p className="text-xs text-muted-foreground">{T.onlyInIconsMode}</p>
        )}
        {groups.length === 0 && (
            <p className="text-sm text-muted-foreground">
                {MY_TABLE_TEXT.noCatalog}
            </p>
        )}
        {groups.map(group => (
            <div key={group.group} className="space-y-0.5">
                <ReportSettingsSubheading>
                    {MY_TABLE_TEXT.groups[group.group]}
                </ReportSettingsSubheading>
                {group.columns.map(column => (
                    <ReportSettingsColumnIconRow
                        key={column.key}
                        column={column}
                        onChange={onChange}
                    />
                ))}
            </div>
        ))}
    </SectionCard>
);
