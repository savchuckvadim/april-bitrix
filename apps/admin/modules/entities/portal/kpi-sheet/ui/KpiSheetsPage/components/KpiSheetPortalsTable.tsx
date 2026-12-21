import Link from 'next/link';
import { ToneBadge } from '@workspace/april-ui/badges';
import { KPI_SHEET_LIST_TEXT } from '../../../consts/kpi-sheet-list.const';
import {
    KPI_SHEET_TEXT,
    portalCardHref,
} from '../../../consts/kpi-sheet.const';
import { kpiSheetItemSpreadsheetView } from '../../../lib/kpi-sheet-list-view';
import type { KpiSheetPortalItem } from '../../../model';
import { KpiSheetLastWritten } from '../../shared/KpiSheetLastWritten';
import { KpiSheetPortalError } from '../../shared/KpiSheetPortalError';
import { KpiSheetSpreadsheetLink } from '../../shared/KpiSheetSpreadsheetLink';

const C = KPI_SHEET_LIST_TEXT.columns;
const TH = 'py-1 pr-3 text-left text-xs font-normal text-muted-foreground';

/**
 * Порталы с таблицей: портал (ссылка на его карточку), таблица и лист,
 * ночная запись (и «каждый час»), последняя записанная дата и ошибки
 * записи за 31 день (сколько дней и самая свежая).
 */
export const KpiSheetPortalsTable = ({
    portals,
}: {
    portals: readonly KpiSheetPortalItem[];
}) => (
    <div className="overflow-x-auto">
        <table className="w-full text-sm">
            <thead>
                <tr>
                    <th className={TH}>{C.portal}</th>
                    <th className={TH}>{C.spreadsheet}</th>
                    <th className={TH}>{C.enabled}</th>
                    <th className={TH}>{C.lastWritten}</th>
                    <th className={TH}>{C.lastError}</th>
                </tr>
            </thead>
            <tbody>
                {portals.map(item => (
                    <tr key={item.portalId} className="border-t align-top">
                        <td className="py-1.5 pr-3">
                            <Link
                                href={portalCardHref(item.portalId)}
                                className="text-primary hover:underline"
                            >
                                {item.domain}
                            </Link>
                        </td>
                        <td className="py-1.5 pr-3">
                            <KpiSheetSpreadsheetLink
                                view={kpiSheetItemSpreadsheetView(item)}
                            />
                            <span className="block text-xs text-muted-foreground">
                                «{item.tabName}»
                            </span>
                        </td>
                        <td className="py-1.5 pr-3">
                            <span className="flex flex-wrap gap-1">
                                <ToneBadge
                                    tone={item.enabled ? 'success' : 'muted'}
                                    variant="soft"
                                    size="sm"
                                >
                                    {item.enabled
                                        ? KPI_SHEET_TEXT.enabledOn
                                        : KPI_SHEET_TEXT.enabledOff}
                                </ToneBadge>
                                {item.todayHourly && (
                                    <ToneBadge
                                        tone="info"
                                        variant="soft"
                                        size="sm"
                                    >
                                        {KPI_SHEET_LIST_TEXT.hourly}
                                    </ToneBadge>
                                )}
                            </span>
                        </td>
                        <td className="py-1.5 pr-3">
                            <KpiSheetLastWritten item={item} />
                        </td>
                        <td className="max-w-md py-1.5">
                            <KpiSheetPortalError item={item} />
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);
