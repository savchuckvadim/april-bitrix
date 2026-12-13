import type { DbTableDto } from '@workspace/nest-admin-api';
import { bytesLabel, dateLabel, rowsLabel, sharePercent } from '../lib/db-tables-format';

const TH = 'py-1 text-left text-xs font-normal text-muted-foreground';
const TH_RIGHT = 'py-1 text-right text-xs font-normal text-muted-foreground';

/** Полоса доли таблицы от всей базы. */
const ShareBar = ({ percent }: { percent: number }) => (
    <div className="h-1.5 w-full rounded bg-muted">
        <div className="h-1.5 rounded bg-amber-500" style={{ width: `${Math.max(1, percent)}%` }} />
    </div>
);

/** Таблицы базы, самые большие сверху. */
export const DbTablesTable = ({ tables, totalBytes }: { tables: DbTableDto[]; totalBytes: number }) => (
    <div className="overflow-x-auto">
        <table className="w-full text-sm">
            <thead>
                <tr>
                    <th className={TH}>Таблица</th>
                    <th className={TH_RIGHT}>Размер</th>
                    <th className="w-1/5" />
                    <th className={TH_RIGHT}>Строк</th>
                    <th className={TH_RIGHT}>Создана</th>
                    <th className={TH_RIGHT}>Изменена</th>
                </tr>
            </thead>
            <tbody>
                {tables.map(table => {
                    const percent = sharePercent(table.totalBytes, totalBytes);
                    return (
                        <tr key={table.name} className="border-t">
                            <td className="py-1">
                                {table.name}
                                {table.cleanupTarget && (
                                    <span className="ml-2 text-xs text-amber-600">можно очистить</span>
                                )}
                            </td>
                            <td className="text-right font-medium">{bytesLabel(table.totalBytes)}</td>
                            <td className="px-2">
                                <ShareBar percent={percent} />
                            </td>
                            <td className="text-right">{rowsLabel(table.approxRows)}</td>
                            <td className="text-right text-muted-foreground">{dateLabel(table.createdAt)}</td>
                            <td className="text-right text-muted-foreground">{dateLabel(table.updatedAt)}</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    </div>
);
