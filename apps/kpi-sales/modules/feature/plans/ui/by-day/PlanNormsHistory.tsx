'use client';

import { PLAN_NORMS_NOW_TEXT } from '../../lib/plan-norms-now.texts';
import type { PlanNormGroupView } from '../../lib/plan-norms-view.util';
import { PLANS_BY_DAY_TEXT } from '../../lib/plans-by-day.texts';
import { PlanNormRow } from './PlanNormRow';

const T = PLANS_BY_DAY_TEXT.norms;

interface PlanNormsHistoryProps {
    groups: readonly PlanNormGroupView[];
    indicatorName: (code: string) => string;
    employeeName: (userId: number | null) => string;
    onHistory: (group: PlanNormGroupView) => void;
}

/**
 * «История норм» — свёрнута по умолчанию: все нормы (показатель × кому) с
 * состоянием — действует, перекрыта общей нормой с …, ещё не действует,
 * ближайшая будущая; по кнопке у строки — все версии.
 */
export const PlanNormsHistory = ({
    groups,
    indicatorName,
    employeeName,
    onHistory,
}: PlanNormsHistoryProps) => (
    <details className="rounded-md border border-dashed border-border/60 p-2">
        <summary
            className="cursor-pointer text-xs text-muted-foreground"
            title={PLAN_NORMS_NOW_TEXT.historyHint}
        >
            {`${PLAN_NORMS_NOW_TEXT.history} (${groups.length})`}
        </summary>
        <div className="mt-2 max-h-[50vh] overflow-auto">
            <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground">
                    <tr>
                        <th scope="col" className="text-left font-normal">
                            {T.indicator}
                        </th>
                        <th scope="col" className="text-left font-normal">
                            {T.employee}
                        </th>
                        <th scope="col" className="text-left font-normal">
                            {T.value}
                        </th>
                        <th scope="col" className="text-left font-normal">
                            {T.validFrom}
                        </th>
                        <th scope="col" />
                    </tr>
                </thead>
                <tbody>
                    {groups.map(group => (
                        <PlanNormRow
                            key={group.key}
                            group={group}
                            indicatorName={indicatorName(group.code)}
                            employeeName={employeeName(group.userId)}
                            onHistory={onHistory}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    </details>
);
