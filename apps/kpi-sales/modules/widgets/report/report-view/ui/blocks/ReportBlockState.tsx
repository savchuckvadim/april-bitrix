'use client';
import type { ReactNode } from 'react';
import { SourceStatusNote } from '@/modules/shared';
import type { ReportBlockView } from '../../lib/report-block-view.util';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';

interface ReportBlockStateProps {
    /** Что показать вместо цифр блока. */
    view: Exclude<ReportBlockView, 'data'>;
    /** «Считаем события…». */
    pendingText: string;
    /** «События не загрузились — нажмите «Повторить» над отчётом.». */
    failedText: string;
    /** Ожидание затянулось — подсказка «ещё считается — можно сузить период». */
    isLongWait?: boolean;
    /** Под текстом загрузки — каркас таблицы (события: имена и прочерки). */
    skeleton?: ReactNode;
}

/**
 * Место блока тела отчёта без цифр: «считаем…» (с каркасом таблицы, если
 * он есть, и подсказкой при долгом расчёте), «не загрузилось» (повтор —
 * «Повторить» над отчётом) или «нет данных». Ноль вместо ещё не
 * посчитанного числа не показывается никогда.
 */
export const ReportBlockState = ({
    view,
    pendingText,
    failedText,
    isLongWait = false,
    skeleton,
}: ReportBlockStateProps) => {
    if (view === 'empty') {
        return (
            <p className="py-2 text-sm text-muted-foreground">
                {REPORT_BLOCKS_TEXT.empty}
            </p>
        );
    }
    return (
        <>
            <SourceStatusNote
                status={view}
                pendingText={pendingText}
                failedText={failedText}
                pendingHint={isLongWait ? REPORT_BLOCKS_TEXT.longWait : undefined}
            />
            {view === 'pending' && skeleton}
        </>
    );
};
