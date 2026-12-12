'use client';

import { SectionCard } from '@workspace/april-ui';
import { DATA_IMPORT_TEXT, type DataImportPreview } from '@/modules/entities/data-import';
import { NoteText } from '../common/NoteText';
import { PreviewColumns } from './PreviewColumns';
import { PreviewCompanies } from './PreviewCompanies';
import { PreviewCompetitors } from './PreviewCompetitors';
import { PreviewIssues } from './PreviewIssues';
import { PreviewTotals } from './PreviewTotals';
import { PreviousUploadNotice } from './PreviousUploadNotice';

interface PreviewCardProps {
    preview: DataImportPreview;
    /** Загрузка на первом шаге: карточка раскрыта и подсказывает следующий шаг. */
    atStart: boolean;
    names: ReadonlyMap<string, string>;
    onOpenImport: (importId: string) => void;
}

/**
 * Что в файле: числа, колонки, конкуренты, замечания по строкам и первые
 * компании. Сразу после загрузки — разбор из ответа (с пометкой о прошлой
 * загрузке того же файла); открытой позже — сохранённый разбор с бэка.
 */
export const PreviewCard = ({ preview, atStart, names, onOpenImport }: PreviewCardProps) => (
    <SectionCard title={DATA_IMPORT_TEXT.preview.title} collapsible defaultOpen={atStart}>
        <div className="space-y-4">
            {preview.previousUpload && (
                <PreviousUploadNotice
                    previous={preview.previousUpload}
                    names={names}
                    onOpen={onOpenImport}
                />
            )}
            <PreviewTotals preview={preview} />
            <PreviewColumns columns={preview.columns} />
            <PreviewCompetitors competitors={preview.competitors} />
            <PreviewIssues issues={preview.issues} />
            <PreviewCompanies companies={preview.companies} />
            {atStart && <NoteText>{DATA_IMPORT_TEXT.preview.next}</NoteText>}
        </div>
    </SectionCard>
);
