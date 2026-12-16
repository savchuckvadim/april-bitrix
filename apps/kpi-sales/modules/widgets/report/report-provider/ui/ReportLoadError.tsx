'use client';
import { AlertTriangle } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import { useReportLoadErrors } from '@/modules/feature/report-flow';
import { REPORT_LOAD_ERROR_TEXT } from '../lib/report-load-error.texts';

/**
 * Место тела отчёта, когда запрос главного источника вкладки упал и
 * показать нечего: ошибка словами и «Повторить». Сам запрос не повторяется
 * (иначе ходил бы по кругу), поэтому кнопка — единственный путь, кроме
 * «Применить» и смены фильтра.
 */
export const ReportLoadError = () => {
    const { retry } = useReportLoadErrors();

    return (
        <EmptyState
            icon={AlertTriangle}
            tone="warning"
            title={REPORT_LOAD_ERROR_TEXT.title}
            description={REPORT_LOAD_ERROR_TEXT.description}
            actions={
                <Button
                    variant="outline"
                    className="h-8 cursor-pointer"
                    onClick={retry}
                >
                    {REPORT_LOAD_ERROR_TEXT.retry}
                </Button>
            }
        />
    );
};
