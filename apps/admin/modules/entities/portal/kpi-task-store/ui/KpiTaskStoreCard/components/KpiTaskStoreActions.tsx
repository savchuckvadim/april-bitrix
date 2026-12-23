'use client';

import { useState } from 'react';
import { AButton } from '@workspace/april-ui';
import { KPI_TASK_STORE_TEXT } from '../../../consts/kpi-task-store.const';
import { useKpiTaskStoreReload } from '../../../lib/hooks/use-kpi-task-store';
import {
    askReload,
    cancelReload,
    confirmReload,
    RELOAD_CONFIRM_CLOSED,
    type ReloadConfirmState,
} from '../../../lib/kpi-task-store-confirm';
import { kpiTaskStoreErrorText } from '../../../lib/kpi-task-store-error';
import { reloadResultView } from '../../../lib/kpi-task-store-view';
import { KPI_TASK_STORE_RELOAD_SCOPE } from '../../../model';
import { KpiTaskStoreReloadConfirm } from './KpiTaskStoreReloadConfirm';

const T = KPI_TASK_STORE_TEXT;

/** Ответ последней перечитки: текст и тон строки. */
interface LastOutcome {
    text: string;
    tone: 'ok' | 'warning' | 'error';
}

const OUTCOME_CLASS: Record<LastOutcome['tone'], string> = {
    ok: 'text-sm',
    warning: 'text-sm text-warning',
    error: 'text-sm text-destructive',
};

/**
 * «Перечитать открытые» и «Перечитать все»: кнопка только спрашивает —
 * перечитка ставится после подтверждения в окне на странице. Под
 * кнопками — ответ: «Поставлено в очередь», «уже идёт» или ошибка.
 */
export const KpiTaskStoreActions = ({ domain }: { domain: string }) => {
    const [confirm, setConfirm] =
        useState<ReloadConfirmState>(RELOAD_CONFIRM_CLOSED);
    const [last, setLast] = useState<LastOutcome | null>(null);
    const reload = useKpiTaskStoreReload();
    const busy = reload.isPending;

    const run = () => {
        const { next, run: scope } = confirmReload(confirm);
        setConfirm(next);
        if (!scope) return;
        reload.mutate(
            { domain, scope },
            {
                onSuccess: result => setLast(reloadResultView(result)),
                onError: error =>
                    setLast({
                        text: `${T.actionError}: ${kpiTaskStoreErrorText(error)}`,
                        tone: 'error',
                    }),
            },
        );
    };

    return (
        <div className="space-y-2 border-t pt-3">
            <div className="flex flex-wrap items-center gap-2">
                <AButton
                    title={T.reloadOpen}
                    size="small"
                    isActive={!busy}
                    clickHendler={() =>
                        setConfirm(askReload(KPI_TASK_STORE_RELOAD_SCOPE.open))
                    }
                />
                <AButton
                    title={T.reloadFull}
                    size="small"
                    color="warning"
                    isActive={!busy}
                    clickHendler={() =>
                        setConfirm(askReload(KPI_TASK_STORE_RELOAD_SCOPE.full))
                    }
                />
            </div>
            {last && <p className={OUTCOME_CLASS[last.tone]}>{last.text}</p>}
            <KpiTaskStoreReloadConfirm
                scope={confirm.asking}
                saving={busy}
                onCancel={() => setConfirm(cancelReload())}
                onConfirm={run}
            />
        </div>
    );
};
