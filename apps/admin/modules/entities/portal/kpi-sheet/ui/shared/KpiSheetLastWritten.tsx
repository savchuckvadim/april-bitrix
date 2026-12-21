import { kpiSheetLastWrittenView } from '../../lib/kpi-sheet-list-view';
import type { KpiSheetPortalItem } from '../../model';

/** Последняя записанная дата портала и пометка «записан в другую таблицу». */
export const KpiSheetLastWritten = ({
    item,
}: {
    item: KpiSheetPortalItem | null;
}) => {
    const view = kpiSheetLastWrittenView(item);
    return (
        <span className="block">
            {view.text}
            {view.note && (
                <span className="block text-xs text-warning">{view.note}</span>
            )}
        </span>
    );
};
