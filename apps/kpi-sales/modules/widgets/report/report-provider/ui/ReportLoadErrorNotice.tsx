'use client';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useReportLoadErrors } from '@/modules/feature/report-flow';
import {
    formatFailedSources,
    REPORT_LOAD_ERROR_TEXT,
} from '../lib/report-load-error.texts';

/**
 * Плашка над телом отчёта: не загрузился источник, без которого страница
 * живёт (звонки на «Все» и «Объединённом», события на «Звонках»), или упал
 * пересчёт уже показанного. Цифр этого источника в планах и конверсиях нет
 * («—»), и сам запрос не повторяется — отсюда «Повторить». Ошибок нет —
 * ничего.
 */
export const ReportLoadErrorNotice = () => {
    const { failed, retry } = useReportLoadErrors();
    if (!failed.length) return null;

    return (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
            <span>
                {REPORT_LOAD_ERROR_TEXT.noticePrefix}{' '}
                {formatFailedSources(failed)}.
            </span>
            <Button
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer px-2 text-xs"
                onClick={retry}
            >
                {REPORT_LOAD_ERROR_TEXT.retry}
            </Button>
        </div>
    );
};
