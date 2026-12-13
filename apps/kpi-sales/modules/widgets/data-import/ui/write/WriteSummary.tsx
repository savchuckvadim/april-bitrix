'use client';

import { DATA_IMPORT_TEXT, type DataImportWriteSummary } from '@/modules/entities/data-import';
import { NoteText } from '../common/NoteText';
import { StatGrid } from '../common/StatGrid';
import { TextList } from '../common/TextList';

const T = DATA_IMPORT_TEXT.write;

const issueLine = (issue: DataImportWriteSummary['errors'][number]): string =>
    `${issue.title || DATA_IMPORT_TEXT.noTitle} (${DATA_IMPORT_TEXT.preview.issueRow.toLowerCase()} ${issue.rowNumbers.join(', ')}): ${issue.message}`;

/** Итог записи: создано, дописано, пропущено, ошибки; замечания и пояснение про откат. */
export const WriteSummary = ({ summary }: { summary: DataImportWriteSummary }) => (
    <div className="space-y-3">
        <h4 className="text-sm font-medium">{T.summary}</h4>
        <StatGrid
            items={[
                { label: T.created, value: summary.created, tone: 'success' },
                { label: T.merged, value: summary.merged },
                { label: T.skipped, value: summary.skipped, tone: 'muted' },
                { label: T.failed, value: summary.failed, tone: summary.failed ? 'destructive' : 'muted' },
                { label: T.contactsCreated, value: summary.contactsCreated },
                { label: T.requisitesCreated, value: summary.requisitesCreated },
            ]}
        />
        <TextList title={T.errors} items={summary.errors.map(issueLine)} tone="destructive" />
        <TextList title={T.warnings} items={summary.warnings.map(issueLine)} tone="warning" />
        <TextList title={T.unrecognizedCompetitors} items={summary.unrecognizedCompetitors} />
        {summary.note && <NoteText>{summary.note}</NoteText>}
    </div>
);
