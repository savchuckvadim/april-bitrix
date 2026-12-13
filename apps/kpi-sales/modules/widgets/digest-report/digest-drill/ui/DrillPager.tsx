'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';

interface DrillPagerProps {
    page: number;
    pageCount: number;
    onPage: (page: number) => void;
}

/** Листалка страниц по 50 строк; одна страница — не показывается. */
export const DrillPager = ({ page, pageCount, onPage }: DrillPagerProps) => {
    if (pageCount <= 1) return null;
    return (
        <div className="flex items-center justify-end gap-2 text-xs">
            <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0"
                aria-label="Предыдущая страница"
                disabled={page <= 1}
                onClick={() => onPage(page - 1)}
            >
                <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="tabular-nums text-muted-foreground">
                Страница {page} из {pageCount}
            </span>
            <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0"
                aria-label="Следующая страница"
                disabled={page >= pageCount}
                onClick={() => onPage(page + 1)}
            >
                <ChevronRight className="h-4 w-4" />
            </Button>
        </div>
    );
};
