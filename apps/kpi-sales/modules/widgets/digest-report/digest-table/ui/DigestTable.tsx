'use client';

import { DigestSection } from '../../digest-section';
import { ReportGroupTabs } from '@/modules/feature/report-tabs';
import { useDigestTable } from '../hooks/use-digest-table';
import { DigestColumnsControl } from './DigestColumnsControl';
import { DigestTableView } from './DigestTableView';

/** «По сотрудникам»: сводная таблица и разбивка по отделам/группам. */
export const DigestTable = () => {
    const table = useDigestTable();

    const renderRows = (userIds?: Set<number>) => {
        const subset = userIds
            ? table.rows.filter(row => userIds.has(row.userId))
            : table.rows;
        return (
            <DigestTableView
                rows={table.sortedRowsOf(subset)}
                totals={table.totalsOf(subset)}
                columns={table.columnSettings.columns}
                sort={table.sort}
                onSort={table.toggleSort}
                context={table.cellContext}
                focusUserId={table.focusUserId}
                onFocus={table.toggleFocus}
                onOpenCell={table.openCell}
            />
        );
    };

    return (
        <DigestSection
            widget="employees"
            title="По сотрудникам"
            description="Клик по имени — фокус на сотруднике: часы, лента и сравнение только по нему. Наведите на число — разбивка, нажмите — список того, что за ним стоит."
            actions={<DigestColumnsControl settings={table.columnSettings} />}
        >
            <ReportGroupTabs
                presentUserIds={table.presentUserIds}
                renderSummary={() => renderRows()}
                renderSection={userIds => renderRows(userIds)}
            />
        </DigestSection>
    );
};
