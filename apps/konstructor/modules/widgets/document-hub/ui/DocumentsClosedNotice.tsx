'use client';

import { Button } from '@workspace/ui/components/button';
import type { FixRoute } from '@/modules/features/build-errors';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';

export interface DocumentsClosedNoticeProps {
    /** Экраны, где исправляют ошибки */
    routes: readonly FixRoute[];
    onOpen: (route: FixRoute) => void;
}

const LABELS: Record<FixRoute, string> = {
    [ROUTE_KONSTRUCTOR.COMPLECT]: 'Открыть наполнение',
    [ROUTE_KONSTRUCTOR.PRICES]: 'Открыть цены',
};

/** Плашка хаба: документы закрыты ошибками состава, рядом переход туда, где их исправляют. */
export const DocumentsClosedNotice = ({ routes, onOpen }: DocumentsClosedNoticeProps) => (
    <div
        role="alert"
        className="flex flex-wrap items-center gap-2 rounded-md border border-destructive bg-destructive/10 px-3 py-2 text-xs text-destructive"
    >
        <span>Исправьте ошибки в составе, чтобы открыть документы.</span>
        {routes.map(route => (
            <Button key={route} variant="outline" size="sm" onClick={() => onOpen(route)}>
                {LABELS[route]}
            </Button>
        ))}
    </div>
);
