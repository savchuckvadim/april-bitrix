import { KPI_SHEET_TEXT } from '../../consts/kpi-sheet.const';
import type { KpiSheetSpreadsheetView } from '../../lib/kpi-sheet-view';

/** Таблица клиента: ссылка в новой вкладке или пояснение, почему её нет. */
export const KpiSheetSpreadsheetLink = ({
    view,
}: {
    view: KpiSheetSpreadsheetView;
}) => {
    if (view.kind === 'link') {
        return (
            <a
                href={view.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
            >
                {KPI_SHEET_TEXT.openSpreadsheet}
            </a>
        );
    }
    return (
        <span
            className={
                view.problem ? 'text-destructive' : 'text-muted-foreground'
            }
        >
            {view.text}
        </span>
    );
};
