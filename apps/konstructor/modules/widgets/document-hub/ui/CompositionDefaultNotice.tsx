'use client';

import { Button } from '@workspace/ui/components/button';

export interface CompositionDefaultNoticeProps {
    onOpen: () => void;
}

/** Плашка хаба: быстрый счёт собрал набор с наполнением по умолчанию, его стоит проверить. */
export const CompositionDefaultNotice = ({ onOpen }: CompositionDefaultNoticeProps) => (
    <div
        className="flex flex-wrap items-center gap-2 rounded-md bg-warning/10 px-3 py-2 text-xs text-warning"
        role="status"
    >
        <span>Наполнение по умолчанию: проверьте перед договором.</span>
        <Button variant="outline" size="sm" onClick={onOpen}>
            Открыть наполнение
        </Button>
    </div>
);
