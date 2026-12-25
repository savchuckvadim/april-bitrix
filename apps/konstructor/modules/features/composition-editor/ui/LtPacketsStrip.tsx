'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@workspace/ui/components/tooltip';
import { cn } from '@workspace/ui/lib/utils';
import { useLtPacketsStrip } from '../hooks/use-lt-packets-strip';
import type { LtPacketLine } from '../lib/lt-packet-line.util';

export interface LtPacketsStripProps {
    lines: LtPacketLine[];
}

/** Место плашки: одна строка мелкого текста, держится и пустым. */
const STRIP_CLASS = 'flex h-7 min-w-0 items-center rounded-md px-3 text-xs';

/**
 * Плашка пакетов над списком LT: галочки одни, а раскладку по пакетам видно
 * сразу. Место у неё постоянное, в одну строку, и держится, даже когда
 * пакетов нет, — появление плашки не сдвигает галочки. Длинный текст
 * обрезается многоточием, весь список — в подсказке по наведению. У пакета с
 * проблемой целиком (бесплатная часть без пакета своего веса) подсказка
 * открывается сама.
 */
export const LtPacketsStrip = ({ lines }: LtPacketsStripProps) => {
    const strip = useLtPacketsStrip(lines);

    if (!strip.hasText) return <div aria-hidden className={STRIP_CLASS} />;

    return (
        <Tooltip open={strip.open} onOpenChange={strip.onOpenChange}>
            <TooltipTrigger asChild>
                <div tabIndex={0} className={cn(STRIP_CLASS, 'cursor-help bg-muted/50')}>
                    {/* пунктир, как у AutoHint: у текста есть подсказка */}
                    <span
                        className={cn(
                            'min-w-0 truncate underline decoration-dotted underline-offset-2',
                            strip.view.isWarning ? 'text-warning' : 'text-muted-foreground',
                        )}
                    >
                        {strip.view.text}
                    </span>
                </div>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-96 text-left">
                <ul className="flex flex-col gap-0.5">
                    {strip.view.items.map(item => (
                        <li key={item.id}>{item.text}</li>
                    ))}
                </ul>
                {strip.view.hint ? <p className="mt-1.5 whitespace-pre-line">{strip.view.hint}</p> : null}
            </TooltipContent>
        </Tooltip>
    );
};
