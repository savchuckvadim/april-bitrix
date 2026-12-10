'use client';

import { FC } from 'react';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';

interface PresentationReportStatusProps {
    hasMissing: boolean;
    isSaving: boolean;
    persistError: string | null;
}

/**
 * Строки под формой отчёта: чего не хватает (после попытки отправки), идёт
 * ли запись в карточку и чем она кончилась. Служебной подсказки «пункты со
 * звёздочкой обязательны» нет (10.12.2026): звёздочка и подсветка
 * незаполненного говорят это сами.
 */
export const PresentationReportStatus: FC<PresentationReportStatusProps> = ({
    hasMissing,
    isSaving,
    persistError,
}) => {
    if (!hasMissing && !isSaving && !persistError) return null;
    return (
        <div className="space-y-1">
            {hasMissing && (
                <p className="text-sm text-destructive">
                    {PRESENTATION_REPORT_TEXT.missing}
                </p>
            )}
            {isSaving && (
                <p className="text-xs text-muted-foreground">
                    {PRESENTATION_REPORT_TEXT.saving}
                </p>
            )}
            {persistError && (
                <p className="text-sm text-destructive">{persistError}</p>
            )}
        </div>
    );
};
