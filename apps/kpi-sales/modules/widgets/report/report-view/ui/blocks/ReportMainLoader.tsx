'use client';
import { useState } from 'react';
import { Processing } from '@/modules/shared';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';

interface ReportMainLoaderProps {
    /** Остаток счётчика на момент появления лоадера, сек. */
    countdownSec: number;
    /** Ожидание затянулось — подсказка «можно сузить период». */
    isLongWait: boolean;
}

/** Главный лоадер на месте тела отчёта: заставка и подсказка под ней. */
export const ReportMainLoader = ({
    countdownSec,
    isLongWait,
}: ReportMainLoaderProps) => {
    // Длительность счётчика фиксируется при появлении: иначе перерисовка
    // запускала бы отсчёт заново.
    const [duration] = useState(countdownSec);
    return (
        <div>
            <Processing
                embedded={{
                    countdownSec: duration,
                    finishedLabel: REPORT_BLOCKS_TEXT.mainLoaderStillCounting,
                }}
            />
            {isLongWait && (
                <div className="text-center text-sm text-muted-foreground">
                    {REPORT_BLOCKS_TEXT.longWait.map(line => (
                        <p key={line}>{line}</p>
                    ))}
                </div>
            )}
        </div>
    );
};
