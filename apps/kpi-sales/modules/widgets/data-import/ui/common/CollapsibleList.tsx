'use client';

import { useState, type ReactNode } from 'react';
import { Button } from '@workspace/ui/components/button';
import { DATA_IMPORT_COLLAPSED_ITEMS, DATA_IMPORT_TEXT } from '@/modules/entities/data-import';

interface CollapsibleListProps<T> {
    items: readonly T[];
    render: (item: T, index: number) => ReactNode;
    /** Сколько показывать свёрнутым. */
    limit?: number;
    className?: string;
}

/** Длинный список: первые строки и «Показать все (N)». */
export function CollapsibleList<T>({
    items,
    render,
    limit = DATA_IMPORT_COLLAPSED_ITEMS,
    className,
}: CollapsibleListProps<T>) {
    const [open, setOpen] = useState(false);
    const shown = open ? items : items.slice(0, limit);
    return (
        <div className={className}>
            <ul className="space-y-1">{shown.map(render)}</ul>
            {items.length > limit && (
                <Button
                    variant="link"
                    size="sm"
                    className="h-6 px-0 text-xs"
                    onClick={() => setOpen(!open)}
                >
                    {open
                        ? DATA_IMPORT_TEXT.preview.collapse
                        : `${DATA_IMPORT_TEXT.preview.showAll} (${items.length.toLocaleString('ru-RU')})`}
                </Button>
            )}
        </div>
    );
}
