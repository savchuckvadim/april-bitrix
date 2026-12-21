'use client';

import type { ReactNode } from 'react';
import { InvoicesHeader } from './InvoicesHeader';

export interface InvoicesPlaceholderProps {
    actions?: ReactNode;
    hasVariantSmart: boolean;
    /** Пустое состояние под шапкой. */
    children: ReactNode;
}

/** Шапка вкладки и пустое состояние под ней: нет сделки, ошибка, счетов нет. */
export const InvoicesPlaceholder = ({ actions, hasVariantSmart, children }: InvoicesPlaceholderProps) => (
    <div className="flex flex-col gap-4">
        <InvoicesHeader actions={actions} hasVariantSmart={hasVariantSmart} />
        {children}
    </div>
);
