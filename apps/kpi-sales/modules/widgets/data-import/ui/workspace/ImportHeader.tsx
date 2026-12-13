'use client';

import { RefreshCw, X } from 'lucide-react';
import { IconAction, ToneBadge } from '@workspace/april-ui';
import {
    DATA_IMPORT_TEXT,
    dataImportStatusView,
    employeeName,
    formatImportCount,
    formatImportDateTime,
    type DataImportState,
} from '@/modules/entities/data-import';

interface ImportHeaderProps {
    session: DataImportState['session'];
    names: ReadonlyMap<string, string>;
    onRefresh: () => void;
    onClose: () => void;
}

/** Заголовок открытой загрузки: файл, кто и когда, состояние, обновить, закрыть. */
export const ImportHeader = ({ session, names, onRefresh, onClose }: ImportHeaderProps) => {
    const view = dataImportStatusView(session.status);
    const { totals } = session;
    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-semibold">{session.fileName}</h3>
                    <ToneBadge tone={view.tone} variant="soft">
                        {view.label}
                    </ToneBadge>
                </div>
                <p className="text-xs text-muted-foreground">
                    {employeeName(names, session.createdByUserId)} · {formatImportDateTime(session.createdAt)} ·{' '}
                    {DATA_IMPORT_TEXT.preview.rows}: {formatImportCount(totals.rows)},{' '}
                    {DATA_IMPORT_TEXT.preview.companies.toLowerCase()}: {formatImportCount(totals.companies)},{' '}
                    {DATA_IMPORT_TEXT.preview.contacts.toLowerCase()}: {formatImportCount(totals.contacts)}
                </p>
            </div>
            <div className="flex items-center gap-1">
                <IconAction icon={RefreshCw} label={DATA_IMPORT_TEXT.refresh} onClick={onRefresh} />
                <IconAction icon={X} label={DATA_IMPORT_TEXT.close} onClick={onClose} />
            </div>
        </div>
    );
};
