'use client';

import { AButton } from '@workspace/april-ui';
import { GlassDialog } from '@workspace/april-ui/surfaces';
import { KPI_DAY_STORE_ENABLE_TEXT } from '../../../consts/kpi-day-store.const';
import {
    enableWarnings,
    monthCheck,
    monthCheckText,
} from '../../../lib/kpi-day-store-enable';
import type { KpiDayStoreStatus } from '../../../model';

const T = KPI_DAY_STORE_ENABLE_TEXT;

interface KpiDayStoreEnableDialogProps {
    open: boolean;
    /** Выбранный месяц (yyyy-MM) — за него итог сверки. */
    month: string;
    /** Состояние дней месяца; ещё не загружено — без итога. */
    status: KpiDayStoreStatus | undefined;
    saving: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

/**
 * Подтверждение перехода хранилища в «включено»: итог сверки за месяц и
 * предупреждения — расхождения, дни без загрузки и с ошибкой.
 */
export const KpiDayStoreEnableDialog = ({
    open,
    month,
    status,
    saving,
    onCancel,
    onConfirm,
}: KpiDayStoreEnableDialogProps) => {
    const warnings = status ? enableWarnings(status) : [];
    return (
        <GlassDialog
            open={open}
            onOpenChange={next => !next && onCancel()}
            size="sm"
        >
            <div className="flex flex-col gap-3">
                <h3 className="text-base font-semibold">{T.title}</h3>
                <p className="text-sm">{T.lead}</p>
                {status && (
                    <p className="text-sm">
                        <b>{T.monthTitle(month)}:</b>{' '}
                        {monthCheckText(monthCheck(status))}
                    </p>
                )}
                {warnings.map(warning => (
                    <p key={warning} className="text-sm text-destructive">
                        {warning}
                    </p>
                ))}
                {status && warnings.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        {T.noWarnings}
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <AButton
                        title={T.cancel}
                        size="small"
                        color="grey"
                        clickHendler={onCancel}
                    />
                    <AButton
                        title={T.confirm}
                        size="small"
                        isActive={!saving}
                        clickHendler={onConfirm}
                    />
                </div>
            </div>
        </GlassDialog>
    );
};
