'use client';

import { FC, ReactNode, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import { moreFieldsSummary } from '../../lib/check-presentation.more';

interface ReportMoreFieldsProps {
    /** Сколько полей под «Ещё». */
    total: number;
    /** Сколько из них уже заполнено (из CRM или введено). */
    filled: number;
    children: ReactNode;
}

/**
 * Необязательные поля отчёта свёрнуты строкой «Ещё N полей · заполнено M»
 * (10.12.2026): обязательное — наверху, остальное — по раскрытию.
 *
 * Пока менеджер блок не трогал, он раскрыт, если в нём что-то уже есть:
 * заполненное не прячется. Свернуть можно и заполненный — значения
 * остаются в форме, строка говорит, сколько заполнено.
 */
export const ReportMoreFields: FC<ReportMoreFieldsProps> = ({
    total,
    filled,
    children,
}) => {
    const [toggled, setToggled] = useState<boolean | null>(null);
    const open = toggled ?? filled > 0;

    return (
        <div className="space-y-2">
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setToggled(!open)}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
                <ChevronRight
                    aria-hidden
                    className={cn(
                        'size-3.5 transition-transform',
                        open && 'rotate-90',
                    )}
                />
                {moreFieldsSummary(total, filled)}
            </button>
            {open && <div className="space-y-2">{children}</div>}
        </div>
    );
};
