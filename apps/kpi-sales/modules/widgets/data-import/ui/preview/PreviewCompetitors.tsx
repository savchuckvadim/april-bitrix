'use client';

import { Info } from 'lucide-react';
import { HintTooltip } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import {
    competitorSummaryLines,
    DATA_IMPORT_PREVIEW_TEXT,
    type DataImportPreview,
} from '@/modules/entities/data-import';
import { CollapsibleList } from '../common/CollapsibleList';

const T = DATA_IMPORT_PREVIEW_TEXT.competitors;

/**
 * Конкуренты строками: «Консультант+ — комплект «Проф» — 2 строки»;
 * нераспознанные — что уйдут в «Другое». В подсказке — в какие поля что
 * пишется (есть ли эти поля на портале — видно в таблице колонок).
 */
export const PreviewCompetitors = ({ competitors }: { competitors: DataImportPreview['competitors'] }) => {
    const lines = competitorSummaryLines(competitors);
    if (lines.length === 0) return null;
    return (
        <div className="space-y-1">
            <h4 className="flex items-center gap-1 text-sm font-medium">
                {T.title}
                <HintTooltip lines={[...T.hint]}>
                    <span tabIndex={0} className="inline-flex cursor-help text-muted-foreground">
                        <Info className="size-3.5" />
                    </span>
                </HintTooltip>
            </h4>
            <CollapsibleList
                items={lines}
                render={line => (
                    <li key={line.key} className={cn('text-xs', line.unrecognized && 'text-warning')}>
                        {line.text}
                    </li>
                )}
            />
        </div>
    );
};
