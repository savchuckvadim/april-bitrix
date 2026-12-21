import { KPI_SHEET_TEXT } from '../../consts/kpi-sheet.const';
import { kpiSheetPortalErrorView } from '../../lib/kpi-sheet-list-view';
import type { KpiSheetPortalItem } from '../../model';

/**
 * Неустранённые ошибки записи портала за 31 день: «Ошибки: N дн.»,
 * причина самой свежей по-русски и к какому дню она — одна подпись для
 * карточки портала и общей страницы. Ошибок нет — «нет».
 */
export const KpiSheetPortalError = ({
    item,
}: {
    item: KpiSheetPortalItem | null;
}) => {
    const view = kpiSheetPortalErrorView(item);
    if (!view) {
        return (
            <span className="text-muted-foreground">
                {KPI_SHEET_TEXT.noError}
            </span>
        );
    }
    return (
        <span className="block text-destructive">
            <b>{view.count}</b> {view.text}
            {view.newest && (
                <span className="block text-xs text-muted-foreground">
                    {view.newest}
                </span>
            )}
        </span>
    );
};
