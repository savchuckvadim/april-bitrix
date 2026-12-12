'use client';

import { SectionCard } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT, type DataImportUpload } from '@/modules/entities/data-import';
import { NoteText } from '../common/NoteText';
import { PreviewColumns } from './PreviewColumns';
import { PreviewCompanies } from './PreviewCompanies';
import { PreviewCompetitors } from './PreviewCompetitors';
import { PreviewIssues } from './PreviewIssues';
import { PreviewTotals } from './PreviewTotals';
import { PreviousUploadNotice } from './PreviousUploadNotice';

interface PreviewCardProps {
    upload: DataImportUpload;
    names: ReadonlyMap<string, string>;
    onOpenImport: (importId: string) => void;
}

/**
 * Что в файле: числа, колонки, конкуренты, замечания по строкам и первые
 * компании. Разбор приходит только при загрузке — у открытой позже загрузки
 * его нет (бэк хранит, но не отдаёт), есть итог проверки дублей.
 */
export const PreviewCard = ({ upload, names, onOpenImport }: PreviewCardProps) => (
    <SectionCard title={DATA_IMPORT_TEXT.preview.title} collapsible defaultOpen>
        <div className="space-y-4">
            {upload.previousUpload && (
                <PreviousUploadNotice
                    previous={upload.previousUpload}
                    names={names}
                    onOpen={onOpenImport}
                />
            )}
            <PreviewTotals upload={upload} />
            <PreviewColumns columns={upload.columns} />
            <PreviewCompetitors competitors={upload.competitors} />
            <PreviewIssues issues={upload.issues} />
            <PreviewCompanies companies={upload.companies} />
            <NoteText>{DATA_IMPORT_TEXT.preview.next}</NoteText>
        </div>
    </SectionCard>
);
