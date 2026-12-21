'use client';

import { useState } from 'react';
import { AButton } from '@workspace/april-ui';
import { MicroSpinner } from '@workspace/april-ui/feedback';
import { KPI_SHEET_ACTIONS_TEXT } from '../../../consts/kpi-sheet.const';
import {
    checkOutcome,
    failedOutcome,
    type KpiSheetOutcome,
} from '../../../lib/kpi-sheet-actions-view';
import { kpiSheetCheckErrorText } from '../../../lib/kpi-sheet-error';
import { useKpiSheetCheck } from '../../../lib/hooks/use-kpi-sheet';
import { KpiSheetOutcomeView } from './KpiSheetOutcomeView';

const T = KPI_SHEET_ACTIONS_TEXT;

interface KpiSheetCheckActionProps {
    domain: string;
    /** Таблица не задана — проверять нечего. */
    disabled: boolean;
}

/**
 * «Проверить доступ»: синхронно открыть файл, найти или создать наш лист
 * и сделать пробную запись; итог — текстом под кнопкой.
 */
export const KpiSheetCheckAction = ({
    domain,
    disabled,
}: KpiSheetCheckActionProps) => {
    const check = useKpiSheetCheck();
    const [outcome, setOutcome] = useState<KpiSheetOutcome | null>(null);

    const run = () =>
        check.mutate(domain, {
            onSuccess: result => setOutcome(checkOutcome(result)),
            onError: error =>
                setOutcome(failedOutcome(kpiSheetCheckErrorText(error))),
        });

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
                <span title={T.checkHint}>
                    <AButton
                        title={T.check}
                        size="small"
                        isActive={!disabled && !check.isPending}
                        clickHendler={run}
                    />
                </span>
                {check.isPending && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MicroSpinner />
                        {T.checking}
                    </span>
                )}
            </div>
            {outcome && !check.isPending && (
                <KpiSheetOutcomeView outcome={outcome} />
            )}
        </div>
    );
};
