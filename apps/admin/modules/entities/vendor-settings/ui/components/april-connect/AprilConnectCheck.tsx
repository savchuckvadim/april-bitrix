'use client';

import { Spinner } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { useAprilConnectCheck } from '../../../lib/hooks/use-april-connect-check';
import { APRIL_CONNECT_CHECK_TEXT as TEXT } from '../../../model';
import { AprilConnectReport } from './AprilConnectReport';

/**
 * «Проверить связь» в группе сервера оплат: бэк опрашивает april-connect с
 * ключом из настроек и возвращает отчёт. Тот же отчёт раз в день уходит в
 * Телеграм, если что-то упало. Ключ в отчёт не попадает.
 */
export function AprilConnectCheck() {
    const { run, isPending, report, error } = useAprilConnectCheck();

    return (
        <div className="space-y-3 rounded-lg border border-dashed p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" disabled={isPending} onClick={run}>
                    {isPending && <Spinner size="sm" label={TEXT.running} />}
                    {isPending ? TEXT.running : TEXT.run}
                </Button>
                {isPending && (
                    <span className="text-xs text-muted-foreground">{TEXT.pendingHint}</span>
                )}
            </div>
            <p className="text-xs text-muted-foreground">{TEXT.hint}</p>
            {error && (
                <p className="text-destructive">
                    {TEXT.requestError}: {error}
                </p>
            )}
            {report && <AprilConnectReport report={report} />}
        </div>
    );
}
