'use client';

import { Building2 } from 'lucide-react';

export interface ProviderChipLabelProps {
    name: string | null;
    /** Тонкая шапка: без подписи «Поставщик:», только иконка и название */
    slim: boolean;
}

/** Содержимое чипа поставщика: иконка, подпись и название; длинное обрезается многоточием. */
export const ProviderChipLabel = ({ name, slim }: ProviderChipLabelProps) => (
    <span className="flex min-w-0 items-center gap-1">
        <Building2 aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        {slim ? null : <span className="shrink-0 text-muted-foreground">Поставщик:</span>}
        <span className="min-w-0 truncate text-foreground">{name ?? 'не выбран'}</span>
    </span>
);
