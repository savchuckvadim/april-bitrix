'use client';

import type { Tone } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import { formatImportCount } from '@/modules/entities/data-import';

export interface StatItem {
    label: string;
    value: number;
    /** Пояснение мелко под числом: «из них без адреса — 3». */
    note?: string;
    /** Цвет числа: ошибки — красным, созданное — зелёным. */
    tone?: Extract<Tone, 'success' | 'warning' | 'destructive' | 'muted'>;
}

const TONE_TEXT: Readonly<Record<NonNullable<StatItem['tone']>, string>> = {
    success: 'text-success',
    warning: 'text-warning',
    destructive: 'text-destructive',
    muted: 'text-muted-foreground',
};

/** Ряд чисел-плиток: подпись сверху, число крупно. */
export const StatGrid = ({ items }: { items: readonly StatItem[] }) => (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map(item => (
            <div key={item.label} className="rounded-md border border-border/60 px-3 py-2">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd
                    className={cn(
                        'text-lg font-semibold tabular-nums',
                        item.tone && TONE_TEXT[item.tone],
                    )}
                >
                    {formatImportCount(item.value)}
                </dd>
                {item.note && <dd className="text-xs text-muted-foreground">{item.note}</dd>}
            </div>
        ))}
    </dl>
);
