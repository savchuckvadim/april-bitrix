'use client';

import { FC } from 'react';

interface KpiRecordTagsSectionTitleProps {
    title: string;
    hint?: string;
}

/** Подпись раздела окна «Изменить признаки» (признаки, источник, автоматические). */
export const KpiRecordTagsSectionTitle: FC<KpiRecordTagsSectionTitleProps> = ({
    title,
    hint,
}) => (
    <p className="text-xs font-medium text-muted-foreground">
        {title}
        {hint && <span className="font-normal"> · {hint}</span>}
    </p>
);
