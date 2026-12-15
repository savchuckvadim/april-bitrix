'use client';

import { SectionCard } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import type {
    ReportTableHeaderMode,
    ReportTablePortalDefaults,
} from '@/modules/feature/report-table-view';
import { MY_TABLE_TEXT } from '../consts/report-settings-my-table.texts';
import { TABLE_VIEW_TEXT } from '../consts/report-settings-table-view.texts';
import { tableViewSummary } from '../lib/report-settings-table-view';
import { ReportSettingsTableViewControls } from './ReportSettingsTableViewControls';

const T = MY_TABLE_TEXT.header;
const MY = TABLE_VIEW_TEXT.my;

interface ReportSettingsTableHeaderCardProps {
    /** Действующий вид: свой выбор, а где его нет — вид портала. */
    mode: ReportTableHeaderMode;
    groups: boolean;
    /** Вид портала по умолчанию — для подписи и «Как у портала». */
    portal: ReportTablePortalDefaults;
    /** Сотрудник выбрал свою шапку или группы. */
    ownView: boolean;
    onModeChange: (mode: ReportTableHeaderMode) => void;
    onGroupsChange: (groups: boolean) => void;
    onReset: () => void;
}

/**
 * «Шапка таблиц» в «Моей таблице»: вид шапки и группы колонок для себя.
 * Пока сотрудник ничего не выбрал — вид портала (подпись об этом); выбрал
 * — кнопка «Как у портала» возвращает вид портала.
 */
export const ReportSettingsTableHeaderCard = ({
    mode,
    groups,
    portal,
    ownView,
    onModeChange,
    onGroupsChange,
    onReset,
}: ReportSettingsTableHeaderCardProps) => {
    const summary = tableViewSummary(portal);
    return (
        <SectionCard title={T.title} density="compact">
            <ReportSettingsTableViewControls
                idPrefix="report-settings-my-table"
                mode={mode}
                groups={groups}
                onModeChange={onModeChange}
                onGroupsChange={onGroupsChange}
            />
            <p className="text-xs text-muted-foreground">{T.note}</p>
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs text-muted-foreground">
                    {ownView ? MY.ownView(summary) : MY.portalView(summary)}
                </p>
                {ownView && (
                    <Button variant="outline" size="sm" onClick={onReset}>
                        {MY.reset}
                    </Button>
                )}
            </div>
        </SectionCard>
    );
};
