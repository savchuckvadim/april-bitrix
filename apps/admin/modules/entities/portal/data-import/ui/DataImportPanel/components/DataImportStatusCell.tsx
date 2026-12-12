'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { statusView } from '../../../lib/data-import-view';
import type { DataImportFieldRow } from '../../../model';

/** Статус колонки: цветной бейдж (подсказка — по наведению) и что не так. */
export const DataImportStatusCell = ({ row }: { row: DataImportFieldRow }) => {
    const view = statusView(row.status);
    return (
        <div className="flex flex-col gap-1">
            <span title={view.hint}>
                <ToneBadge tone={view.tone} variant="soft" size="sm">
                    {view.label}
                </ToneBadge>
            </span>
            {row.problem && (
                <span className="whitespace-normal text-xs text-muted-foreground">
                    {row.problem}
                </span>
            )}
        </div>
    );
};
