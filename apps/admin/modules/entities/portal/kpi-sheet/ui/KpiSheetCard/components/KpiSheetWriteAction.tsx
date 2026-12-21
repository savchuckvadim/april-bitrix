'use client';

import { useState } from 'react';
import { AButton, MicroSegmented } from '@workspace/april-ui';
import { MicroSpinner } from '@workspace/april-ui/feedback';
import { KPI_SHEET_ACTIONS_TEXT } from '../../../consts/kpi-sheet.const';
import {
    failedOutcome,
    writeOutcome,
    type KpiSheetOutcome,
} from '../../../lib/kpi-sheet-actions-view';
import { kpiSheetErrorText } from '../../../lib/kpi-sheet-error';
import { daysWord } from '../../../lib/kpi-sheet-format';
import {
    isoToday,
    nightWindow,
    resolveWriteMode,
    writePeriodProblem,
    writeRequestOf,
} from '../../../lib/kpi-sheet-period';
import { useKpiSheetWrite } from '../../../lib/hooks/use-kpi-sheet';
import {
    KPI_SHEET_WRITE_MODE,
    type KpiSheetDayRange,
    type KpiSheetWriteMode,
    type KpiSheetWriteResult,
} from '../../../model';
import { KpiSheetDateInput } from './KpiSheetDateInput';
import { KpiSheetOutcomeView } from './KpiSheetOutcomeView';

const T = KPI_SHEET_ACTIONS_TEXT;

interface KpiSheetWriteActionProps {
    domain: string;
    /** Глубина ночной записи — окно по умолчанию. */
    backfillDays: number;
    /** Таблица не задана — писать некуда. */
    disabled: boolean;
    /** Поставленная запись идёт — состояние перечитывается само, новую не поставить. */
    watching: boolean;
    /** Запись поставлена или уже идёт — начать следить за днями. */
    onQueued: (result: KpiSheetWriteResult) => void;
}

/**
 * «Записать сейчас»: по умолчанию — окно ночной записи (последние N дней
 * по вчера), по выбору — свои даты (не шире 62 дней). Под кнопкой —
 * ответ сервера и «запись идёт», пока состояние дней перечитывается; на
 * это время кнопка закрыта — повторное нажатие сбило бы наблюдение.
 */
export const KpiSheetWriteAction = ({
    domain,
    backfillDays,
    disabled,
    watching,
    onQueued,
}: KpiSheetWriteActionProps) => {
    const write = useKpiSheetWrite();
    const [mode, setMode] = useState<KpiSheetWriteMode>(
        KPI_SHEET_WRITE_MODE.window,
    );
    const [range, setRange] = useState<KpiSheetDayRange>(() =>
        nightWindow(backfillDays, new Date()),
    );
    const [outcome, setOutcome] = useState<KpiSheetOutcome | null>(null);

    const today = new Date();
    const problem =
        mode === KPI_SHEET_WRITE_MODE.dates
            ? writePeriodProblem(range, today)
            : null;
    const options = [
        {
            value: KPI_SHEET_WRITE_MODE.window,
            label: T.windowOption(backfillDays, daysWord(backfillDays)),
        },
        { value: KPI_SHEET_WRITE_MODE.dates, label: T.datesOption },
    ];

    const run = () =>
        write.mutate(writeRequestOf(domain, mode, range), {
            onSuccess: result => {
                setOutcome(writeOutcome(result));
                onQueued(result);
            },
            onError: error =>
                setOutcome(failedOutcome(kpiSheetErrorText(error))),
        });

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
                <MicroSegmented
                    options={options}
                    value={mode}
                    onChange={value => setMode(resolveWriteMode(value))}
                    ariaLabel={T.writeModeAria}
                />
                {mode === KPI_SHEET_WRITE_MODE.dates && (
                    <>
                        <KpiSheetDateInput
                            label={T.fromLabel}
                            value={range.from}
                            max={isoToday(today)}
                            onChange={from => setRange({ ...range, from })}
                        />
                        <KpiSheetDateInput
                            label={T.toLabel}
                            value={range.to}
                            max={isoToday(today)}
                            onChange={to => setRange({ ...range, to })}
                        />
                    </>
                )}
                <span title={T.writeHint}>
                    <AButton
                        title={T.write}
                        size="small"
                        color="warning"
                        isActive={
                            !disabled &&
                            !problem &&
                            !write.isPending &&
                            !watching
                        }
                        clickHendler={run}
                    />
                </span>
            </div>
            {problem && <p className="text-xs text-destructive">{problem}</p>}
            {outcome && !write.isPending && (
                <KpiSheetOutcomeView outcome={outcome} />
            )}
            {watching && (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MicroSpinner />
                    {T.watching}
                </p>
            )}
        </div>
    );
};
