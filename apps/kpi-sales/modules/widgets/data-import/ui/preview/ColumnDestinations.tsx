'use client';

import { ExternalLink } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import {
    DATA_IMPORT_PREVIEW_TEXT,
    destinationView,
    type DataImportColumnDestination,
} from '@/modules/entities/data-import';

const T = DATA_IMPORT_PREVIEW_TEXT.columns;

interface ColumnDestinationsProps {
    domain: string;
    destinations: readonly DataImportColumnDestination[];
}

/**
 * Куда уходит колонка: по строке на место в Битриксе («Компания → Регион»).
 * Поле портала — ссылкой на его настройки; поля нет — зачёркнуто и почему.
 */
export const ColumnDestinations = ({ domain, destinations }: ColumnDestinationsProps) => {
    if (destinations.length === 0) {
        return <span className="text-muted-foreground">{DATA_IMPORT_PREVIEW_TEXT.empty}</span>;
    }
    return (
        <ul className="space-y-0.5">
            {destinations.map((destination, index) => {
                const view = destinationView(domain, destination);
                return (
                    <li key={`${index}-${view.text}`} className="whitespace-normal">
                        {view.url ? (
                            <a
                                href={view.url}
                                target="_blank"
                                rel="noreferrer"
                                title={T.openField}
                                className="inline-flex items-center gap-0.5 text-primary hover:underline"
                            >
                                {view.text}
                                <ExternalLink className="size-3" />
                            </a>
                        ) : (
                            <span className={cn(view.skipped && 'text-muted-foreground line-through')}>
                                {view.text}
                            </span>
                        )}
                        {view.reason && (
                            <span className="ml-1 text-warning">
                                — {T.skip}: {view.reason}
                            </span>
                        )}
                    </li>
                );
            })}
        </ul>
    );
};
