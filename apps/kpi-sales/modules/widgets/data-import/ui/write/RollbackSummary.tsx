'use client';

import { DATA_IMPORT_TEXT, type DataImportRollbackSummary } from '@/modules/entities/data-import';
import { NoteText } from '../common/NoteText';
import { StatGrid } from '../common/StatGrid';
import { TextList } from '../common/TextList';

const T = DATA_IMPORT_TEXT.write;

/** Итог отката: сколько удалено, ошибки, что не вернулось. */
export const RollbackSummary = ({ summary }: { summary: DataImportRollbackSummary }) => (
    <div className="space-y-3">
        <h4 className="text-sm font-medium">{T.rollbackSummary}</h4>
        <StatGrid
            items={[
                { label: T.companiesDeleted, value: summary.companiesDeleted },
                { label: T.contactsDeleted, value: summary.contactsDeleted },
                { label: T.requisitesDeleted, value: summary.requisitesDeleted },
            ]}
        />
        <TextList title={T.errors} items={summary.errors} tone="destructive" />
        {summary.note && <NoteText kind="warning">{summary.note}</NoteText>}
    </div>
);
