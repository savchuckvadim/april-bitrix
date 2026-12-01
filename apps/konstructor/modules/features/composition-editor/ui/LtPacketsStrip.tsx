'use client';

import { cn } from '@workspace/ui/lib/utils';
import { AutoHint } from '@/modules/shared/ui';
import type { LtPacketLine } from '../lib/lt-packet-line.util';

export interface LtPacketsStripProps {
    lines: LtPacketLine[];
}

/**
 * Полоса пакетов над списком LT: галочки одни, а раскладку по пакетам видно
 * сразу. У пакета с проблемой целиком (бесплатная часть без пакета своего
 * веса) подсказка открывается сама.
 */
export const LtPacketsStrip = ({ lines }: LtPacketsStripProps) => {
    if (!lines.length) return null;

    return (
        <ul className="flex flex-col gap-1 rounded-md bg-muted/50 px-3 py-2 text-xs">
            {lines.map(line => (
                <li key={line.id} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="shrink-0 text-muted-foreground">{line.label}</span>
                    <span className="min-w-0 font-medium">{line.title}</span>
                    <AutoHint message={line.hint} side="top" className="ml-auto">
                        <span
                            className={cn(
                                'ml-auto tabular-nums',
                                line.isWarning ? 'text-warning' : 'text-muted-foreground',
                            )}
                        >
                            {line.note}
                        </span>
                    </AutoHint>
                </li>
            ))}
        </ul>
    );
};
