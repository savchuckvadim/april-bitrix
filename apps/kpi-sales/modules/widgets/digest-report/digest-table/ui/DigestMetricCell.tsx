'use client';

import { TableCell } from '@workspace/ui/components/table';
import { HintTooltip } from '@workspace/april-ui';
import { cn } from '@workspace/ui/lib/utils';
import {
    DIGEST_METRIC_BY_CODE,
    DIGEST_PENDING_TEXT,
    formatDigestMetric,
    type DigestMetricCode,
} from '@/modules/entities/digest';

interface DigestMetricCellProps {
    code: DigestMetricCode;
    value: number | null;
    /** Строки разбивки по типам/причинам — тултип при наведении. */
    lines?: string[];
    muted?: boolean;
    bold?: boolean;
    /** Значение ещё загружается (дайджест по частям) — «…» вместо числа. */
    pending?: boolean;
    /** Клик по числу — список того, что за ним стоит; нет — число не кликабельно. */
    onOpen?: () => void;
}

/** Значение метрики с разбивкой в подсказке; кликабельное — открывает список. */
export const DigestMetricCell = ({
    code,
    value,
    lines,
    muted,
    bold,
    pending,
    onOpen,
}: DigestMetricCellProps) => {
    const def = DIGEST_METRIC_BY_CODE[code];
    const text = pending ? DIGEST_PENDING_TEXT : formatDigestMetric(value, def.kind);
    const hasLines = !!lines?.length;
    const className = cn(
        'tabular-nums',
        (muted || pending) && 'text-muted-foreground',
        bold && 'font-semibold',
        hasLines && 'cursor-help underline decoration-dotted underline-offset-2',
        onOpen && 'cursor-pointer hover:text-primary',
    );
    const content = onOpen ? (
        <button
            type="button"
            className={className}
            aria-label={`${def.label}: ${text} — открыть список`}
            onClick={onOpen}
        >
            {text}
        </button>
    ) : (
        <span className={className}>{text}</span>
    );
    return (
        <TableCell className="text-right">
            {hasLines ? (
                <HintTooltip title={def.label} lines={lines}>
                    {content}
                </HintTooltip>
            ) : (
                content
            )}
        </TableCell>
    );
};
