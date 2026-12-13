'use client';

import { useMemo } from 'react';
import { SectionCard } from '@workspace/april-ui';
import {
    competitorBrandTitles,
    DATA_IMPORT_TEXT,
    type DataImportPreview,
} from '@/modules/entities/data-import';
import type { DataImportColumnsResult } from '@/modules/feature/data-import';
import { NoteText } from '../common/NoteText';
import { PreviewColumnsTable } from './PreviewColumnsTable';
import { PreviewCompaniesTable } from './PreviewCompaniesTable';
import { PreviewCompetitors } from './PreviewCompetitors';
import { PreviewIssues } from './PreviewIssues';
import { PreviewTotals } from './PreviewTotals';
import { PreviousUploadNotice } from './PreviousUploadNotice';

interface PreviewCardProps {
    preview: DataImportPreview;
    /** Колонки файла и куда они запишутся (отдельная ручка — сверка с порталом). */
    columns: DataImportColumnsResult;
    domain: string;
    /** Загрузка на первом шаге: карточка раскрыта и подсказывает следующий шаг. */
    atStart: boolean;
    names: ReadonlyMap<string, string>;
    onOpenImport: (importId: string) => void;
}

/**
 * Что в файле: числа, таблица «колонка файла → куда запишем в Битриксе»,
 * конкуренты, замечания по строкам и компании таблицей. Сразу после
 * загрузки — разбор из ответа (с пометкой о прошлой загрузке того же
 * файла); открытой позже — сохранённый разбор с бэка.
 */
export const PreviewCard = ({ preview, columns, domain, atStart, names, onOpenImport }: PreviewCardProps) => {
    const brandTitles = useMemo(() => competitorBrandTitles(preview.competitors), [preview.competitors]);
    return (
        <SectionCard title={DATA_IMPORT_TEXT.preview.title} collapsible defaultOpen={atStart}>
            <div className="space-y-4">
                {preview.previousUpload && (
                    <PreviousUploadNotice previous={preview.previousUpload} names={names} onOpen={onOpenImport} />
                )}
                <PreviewTotals preview={preview} />
                <PreviewColumnsTable domain={domain} result={columns} warnings={preview.columns.warnings} />
                <PreviewCompetitors competitors={preview.competitors} />
                <PreviewIssues issues={preview.issues} />
                <PreviewCompaniesTable
                    companies={preview.companies}
                    total={preview.totals.companies}
                    brandTitles={brandTitles}
                />
                {atStart && <NoteText>{DATA_IMPORT_TEXT.preview.next}</NoteText>}
            </div>
        </SectionCard>
    );
};
