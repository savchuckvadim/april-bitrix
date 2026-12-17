'use client';

import { History } from 'lucide-react';
import { IconAction } from '@workspace/april-ui';
import {
    formatPlanDay,
    formatPlanNumber,
    normSinceText,
    type PlanNormGroupView,
} from '../../lib/plan-norms-view.util';
import {
    PLAN_NORM_UNIT_LABELS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';
import type { PlanNorm } from '../../model/plans-by-day.types';

const T = PLANS_BY_DAY_TEXT.norms;

const valueText = (norm: PlanNorm): string =>
    `${formatPlanNumber(norm.value)} ${PLAN_NORM_UNIT_LABELS[norm.periodUnit]}`;

interface PlanNormRowProps {
    group: PlanNormGroupView;
    indicatorName: string;
    employeeName: string;
    onHistory: (group: PlanNormGroupView) => void;
}

/**
 * Строка нормы: показатель, кому, действующее значение и срок, с какой
 * даты, ближайшая будущая версия. Личная норма, которую перекрыла общая,
 * — приглушённо, «перекрыта общей нормой с …» вместо даты начала.
 */
export const PlanNormRow = ({
    group,
    indicatorName,
    employeeName,
    onHistory,
}: PlanNormRowProps) => (
    <tr className="border-t">
        <td className="py-1 pr-2">{indicatorName}</td>
        <td className="py-1 pr-2">{employeeName}</td>
        <td className="py-1 pr-2">
            {group.active ? (
                valueText(group.active)
            ) : group.overridden ? (
                <span className="text-muted-foreground">
                    {valueText(group.overridden)}
                </span>
            ) : (
                T.notStarted
            )}
            {group.next && (
                <span className="block text-xs text-muted-foreground">
                    {T.next(
                        formatPlanDay(group.next.validFrom),
                        valueText(group.next),
                    )}
                </span>
            )}
        </td>
        <td className="py-1 pr-2 text-muted-foreground">
            {normSinceText(group)}
        </td>
        <td className="py-1 text-right">
            <IconAction
                icon={History}
                label={T.history}
                hint={T.historyHint}
                onClick={() => onHistory(group)}
                size="sm"
            />
        </td>
    </tr>
);
