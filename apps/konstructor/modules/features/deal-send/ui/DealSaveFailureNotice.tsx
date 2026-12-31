'use client';

import { AlertTriangle, X } from 'lucide-react';
import { Spinner } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { useDealSaveFailure } from '../hooks/use-deal-save-failure';

/**
 * Объявление «Сделка не сохранена: причина» на шаге «Документ»: стоит в
 * липкой плашке шагов, пока сделка не сохранится или его не закроют. Документы
 * делаются как обычно, «Пересохранить» повторяет отправку сделки.
 */
export const DealSaveFailureNotice = () => {
    const failure = useDealSaveFailure();
    if (!failure.visible) return null;

    return (
        <div
            role="alert"
            className="mt-2 flex items-center gap-3 rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            <p className="min-w-0 flex-1">{failure.text}</p>
            {failure.canRetry ? (
                <Button type="button" size="sm" variant="outline" disabled={failure.retryDisabled} onClick={failure.resave}>
                    {failure.retryDisabled ? <Spinner size="sm" /> : null}
                    {failure.retryLabel}
                </Button>
            ) : null}
            <Button type="button" size="icon" variant="ghost" aria-label="Закрыть объявление" onClick={failure.dismiss}>
                <X className="h-4 w-4" aria-hidden />
            </Button>
        </div>
    );
};
