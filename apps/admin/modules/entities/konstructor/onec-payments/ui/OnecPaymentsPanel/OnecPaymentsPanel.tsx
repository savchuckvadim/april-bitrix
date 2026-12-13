'use client';

import { ConfirmDialog } from '@/modules/shared/ui/confirm-dialog';
import { ListPager } from '@/modules/shared/ui/list-pager';
import { ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import { useOnecPaymentsPanel } from '../../lib/hooks';
import { OnecPaymentsFilter } from '../OnecPaymentsFilter';
import { OnecPaymentsTable } from '../OnecPaymentsTable';
import { OnecResolveDialog } from '../OnecResolveDialog';

export interface OnecPaymentsPanelProps {
    portalId: number;
}

/**
 * Раздел «Оплаты из 1С»: операции портала, свежие первыми, с долями по
 * версиям счетов. Спорную оплату менеджер привязывает к кандидатам вручную,
 * найденную или привязанную — отвязывает с подтверждением. Итог действия
 * показывается по ответу бэка.
 */
export const OnecPaymentsPanel = ({ portalId }: OnecPaymentsPanelProps) => {
    const panel = useOnecPaymentsPanel(portalId);

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <header className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold">{TEXT.title}</h1>
                <p className="max-w-3xl text-sm text-muted-foreground">{TEXT.subtitle}</p>
            </header>

            <OnecPaymentsFilter
                filter={panel.filter}
                onChange={panel.changeFilter}
                onReset={panel.resetFilter}
                canReset={panel.canReset}
            />

            {panel.loadError && <p className="text-sm text-destructive">{panel.loadError}</p>}

            {panel.pager && (
                <ListPager
                    page={panel.pager.page}
                    pageSize={panel.pager.pageSize}
                    total={panel.pager.total}
                    loading={panel.isFetching}
                    onChange={panel.setPage}
                />
            )}

            {panel.isLoading && <p className="text-sm text-muted-foreground">{TEXT.loading}</p>}
            {panel.isEmpty && <p className="text-sm text-muted-foreground">{TEXT.empty}</p>}
            {panel.rows.length > 0 && (
                <OnecPaymentsTable
                    rows={panel.rows}
                    releasingId={panel.releasingId}
                    onResolve={panel.openResolve}
                    onRelease={panel.askRelease}
                />
            )}

            {panel.resolveTarget && (
                <OnecResolveDialog
                    key={panel.resolveTarget.operationId}
                    portalId={portalId}
                    payment={panel.resolveTarget}
                    onClose={panel.closeResolve}
                />
            )}

            <ConfirmDialog
                open={panel.releaseTarget !== null}
                onOpenChange={panel.closeRelease}
                title={TEXT.releaseTitle}
                description={panel.releaseText}
                confirmLabel={TEXT.releaseConfirm}
                variant="destructive"
                onConfirm={panel.confirmRelease}
            />
        </div>
    );
};
