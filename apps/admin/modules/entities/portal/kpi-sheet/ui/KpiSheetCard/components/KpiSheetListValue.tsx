import type { ReactNode } from 'react';
import {
    kpiSheetListPendingText,
    type KpiSheetListState,
} from '../../../lib/kpi-sheet-list-view';
import type { KpiSheetPortalItem } from '../../../model';

interface KpiSheetListValueProps {
    state: KpiSheetListState;
    /** Значение из готового списка (портала в нём нет — null). */
    render: (item: KpiSheetPortalItem | null) => ReactNode;
}

/**
 * Факт карточки из общего списка порталов: пока список грузится или не
 * загрузился — «загрузка…» или «не загрузилось: …», а не «ещё не писали»
 * и «нет» ошибок.
 */
export const KpiSheetListValue = ({
    state,
    render,
}: KpiSheetListValueProps) => {
    if (state.kind === 'ready') return <>{render(state.item)}</>;
    return (
        <span
            className={
                state.kind === 'failed'
                    ? 'text-destructive'
                    : 'text-muted-foreground'
            }
        >
            {kpiSheetListPendingText(state)}
        </span>
    );
};
