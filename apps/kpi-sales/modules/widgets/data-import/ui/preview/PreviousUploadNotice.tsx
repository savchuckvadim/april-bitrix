'use client';

import { History } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import {
    DATA_IMPORT_TEXT,
    employeeName,
    formatImportDateTime,
    type DataImportUpload,
} from '@/modules/entities/data-import';

interface PreviousUploadNoticeProps {
    previous: NonNullable<DataImportUpload['previousUpload']>;
    names: ReadonlyMap<string, string>;
    onOpen: (importId: string) => void;
}

const T = DATA_IMPORT_TEXT.preview;

/** Плашка «этот файл уже загружали»: когда, кто, ссылка на ту загрузку. */
export const PreviousUploadNotice = ({ previous, names, onOpen }: PreviousUploadNoticeProps) => (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-warning/60 bg-warning/10 px-3 py-2 text-sm">
        <History className="size-4 shrink-0 text-warning" />
        <span>
            {T.previous} {formatImportDateTime(previous.uploadedAt)}
            {' · '}
            {employeeName(names, previous.uploadedByUserId)}
        </span>
        <Button
            variant="link"
            size="sm"
            className="h-6 px-0"
            onClick={() => onOpen(previous.importId)}
        >
            {T.previousOpen}
        </Button>
    </div>
);
