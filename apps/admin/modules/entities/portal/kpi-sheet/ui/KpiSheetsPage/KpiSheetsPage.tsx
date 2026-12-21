'use client';

import { EmptyState } from '@workspace/april-ui/feedback';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { KPI_SHEET_LIST_TEXT } from '../../consts/kpi-sheet-list.const';
import { useKpiSheetList } from '../../lib/hooks/use-kpi-sheet';
import { kpiSheetErrorText } from '../../lib/kpi-sheet-error';
import { KpiSheetAccountBlock } from '../shared/KpiSheetAccountBlock';
import { KpiSheetPortalsTable } from './components/KpiSheetPortalsTable';

const T = KPI_SHEET_LIST_TEXT;

/**
 * Раздел «Настройки» → «Google-таблицы KPI»: служебная учётная запись
 * Google и все порталы с заданной таблицей — включена ли запись,
 * последняя записанная дата, ошибки записи за 31 день, переход в карточку
 * портала.
 */
export const KpiSheetsPage = () => {
    const list = useKpiSheetList();
    const data = list.data;

    return (
        <div className="max-w-5xl space-y-4 pb-8">
            <h1 className="text-3xl font-bold">{T.title}</h1>
            <p className="text-sm text-muted-foreground">{T.lead}</p>
            {list.isLoading && (
                <p className="text-sm text-muted-foreground">{T.loading}</p>
            )}
            {list.error && (
                <p className="text-sm text-destructive">
                    {T.loadError}: {kpiSheetErrorText(list.error)}
                </p>
            )}
            {data && (
                <>
                    <KpiSheetAccountBlock account={data} />
                    <SectionCard
                        title={T.portalsTitle}
                        description={T.countLine(data.portals.length)}
                    >
                        {data.portals.length === 0 ? (
                            <EmptyState
                                title={T.emptyTitle}
                                description={T.emptyDescription}
                            />
                        ) : (
                            <KpiSheetPortalsTable portals={data.portals} />
                        )}
                    </SectionCard>
                </>
            )}
        </div>
    );
};
