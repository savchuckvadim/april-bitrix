'use client';

import {
    DATA_IMPORT_TEXT,
    isRollbackActive,
    type DataImportStatus,
    type DataImportWriteProgress,
} from '@/modules/entities/data-import';
import { ProgressLine } from '../common/ProgressLine';
import { StatGrid } from '../common/StatGrid';

interface WriteProgressProps {
    status: DataImportStatus;
    progress: DataImportWriteProgress | null;
}

const T = DATA_IMPORT_TEXT.write;

const labelOf = (status: DataImportStatus): string => {
    if (isRollbackActive(status)) return T.rollbackRunning;
    return status === 'write_queued' ? T.queued : T.running;
};

/** Ход записи или отката: проценты, штуки и (при записи) создано/дописано/пропущено/ошибки. */
export const WriteProgress = ({ status, progress }: WriteProgressProps) => (
    <div className="space-y-2">
        <ProgressLine
            label={labelOf(status)}
            percent={progress?.percent ?? 0}
            done={progress?.done}
            total={progress?.total}
        />
        {progress && progress.phase === 'write' && (
            <StatGrid
                items={[
                    { label: T.created, value: progress.created, tone: 'success' },
                    { label: T.merged, value: progress.merged },
                    { label: T.skipped, value: progress.skipped, tone: 'muted' },
                    { label: T.failed, value: progress.failed, tone: progress.failed ? 'destructive' : 'muted' },
                ]}
            />
        )}
    </div>
);
