'use client';

import { ExternalLink } from 'lucide-react';
import { HintTooltip } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import type { DataImportMergeNote } from '@/modules/entities/data-import';

/**
 * Что будет с компанией при выбранном решении: «Допишем в компанию «…»»
 * ссылкой в Битрикс, через какой контакт она нашлась и почему выбрана, или
 * честное «дописать некуда».
 */
export const MergeNoteLine = ({ note }: { note: DataImportMergeNote }) => {
    const details = note.details ? (
        <span className={cn('text-muted-foreground', note.hint && 'cursor-help underline decoration-dotted')}>
            ({note.details})
        </span>
    ) : null;
    return (
        <p
            className={cn(
                'flex flex-wrap items-baseline gap-x-1 text-xs',
                note.warning ? 'text-warning' : 'text-foreground',
            )}
        >
            <span>{note.text}</span>
            {note.link && (
                <a
                    href={note.link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                >
                    {note.link.title}
                    <ExternalLink className="size-3" />
                </a>
            )}
            {details && note.hint ? (
                <HintTooltip lines={[note.hint]}>
                    <span tabIndex={0} className="inline-flex">
                        {details}
                    </span>
                </HintTooltip>
            ) : (
                details
            )}
        </p>
    );
};
