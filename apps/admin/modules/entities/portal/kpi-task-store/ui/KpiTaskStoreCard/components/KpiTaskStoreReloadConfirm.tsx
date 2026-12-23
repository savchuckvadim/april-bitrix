'use client';

import { AButton } from '@workspace/april-ui';
import { GlassDialog } from '@workspace/april-ui/surfaces';
import { KPI_TASK_STORE_CANCEL } from '../../../consts/kpi-task-store.const';
import { reloadConfirmView } from '../../../lib/kpi-task-store-view';
import type { KpiTaskStoreReloadScope } from '../../../model';

interface KpiTaskStoreReloadConfirmProps {
    /** О какой перечитке спрашиваем; null — окно закрыто. */
    scope: KpiTaskStoreReloadScope | null;
    saving: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

/** Подтверждение перечитки: сколько это стоит Битриксу и когда лучше запускать. */
export const KpiTaskStoreReloadConfirm = ({
    scope,
    saving,
    onCancel,
    onConfirm,
}: KpiTaskStoreReloadConfirmProps) => {
    const view = scope ? reloadConfirmView(scope) : null;
    return (
        <GlassDialog
            open={view !== null}
            onOpenChange={next => !next && onCancel()}
            size="sm"
        >
            {view && (
                <div className="flex flex-col gap-3">
                    <h3 className="text-base font-semibold">{view.title}</h3>
                    <p className="text-sm">{view.text}</p>
                    <div className="flex justify-end gap-2">
                        <AButton
                            title={KPI_TASK_STORE_CANCEL}
                            size="small"
                            color="grey"
                            clickHendler={onCancel}
                        />
                        <AButton
                            title={view.confirm}
                            size="small"
                            color="warning"
                            isActive={!saving}
                            clickHendler={onConfirm}
                        />
                    </div>
                </div>
            )}
        </GlassDialog>
    );
};
