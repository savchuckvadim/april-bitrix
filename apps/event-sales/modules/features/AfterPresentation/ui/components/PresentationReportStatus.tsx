'use client';

import { FC } from 'react';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';

interface PresentationReportStatusProps {
    hasMissing: boolean;
    isSaving: boolean;
    persistError: string | null;
}

/**
 * Строки под формой отчёта: что обязательно, чего не хватает, идёт ли
 * запись в карточку и чем она кончилась.
 */
export const PresentationReportStatus: FC<PresentationReportStatusProps> = ({
    hasMissing,
    isSaving,
    persistError,
}) => (
    <div className="space-y-1">
        <p
            className={
                hasMissing
                    ? 'text-sm text-destructive'
                    : 'text-xs text-muted-foreground'
            }
        >
            {hasMissing
                ? PRESENTATION_REPORT_TEXT.missing
                : PRESENTATION_REPORT_TEXT.requiredHint}
        </p>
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
