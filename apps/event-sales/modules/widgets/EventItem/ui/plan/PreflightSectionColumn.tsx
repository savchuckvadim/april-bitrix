'use client';

import { FC } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import type { PreflightItemKind } from '@/modules/processes/event/lib/send-preflight';
import type { PreflightSectionView } from '@/modules/processes/event/lib/send-preflight-sections';
import { PreflightItemRow } from './PreflightItemRow';

interface PreflightSectionColumnProps {
    section: PreflightSectionView;
    /** Виды, которые уже заполнены, — пункт на месте, с галочкой. */
    doneKinds: ReadonlySet<PreflightItemKind>;
    /** Доп. классы раздела — например на две колонки сетки. */
    className?: string;
}

/**
 * Раздел окна «Осталось заполнить» — одна колонка: заголовок и пункты друг
 * под другом.
 *
 * Колонка — контейнер своих пунктов (`@container`): тип звонка и срок
 * встают в две колонки, только когда сама колонка достаточно широкая, в
 * тесной — в одну.
 */
export const PreflightSectionColumn: FC<PreflightSectionColumnProps> = ({
    section,
    doneKinds,
    className,
}) => (
    <section
        aria-label={section.title}
        className={cn('@container min-w-0 space-y-3', className)}
    >
        <h3 className="border-b pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {section.title}
        </h3>
        {section.items.map(item => (
            <PreflightItemRow
                key={item.kind}
                item={item}
                isDone={doneKinds.has(item.kind)}
            />
        ))}
    </section>
);
