'use client';

import { useMemo, useState } from 'react';
import { SectionCard } from '@workspace/april-ui';
import type { PlanEmployee } from '../../hooks/use-plan-employees';
import { usePlanNorms } from '../../hooks/use-plan-norms';
import {
    canEditNormGroup,
    groupPlanNorms,
    type PlanNormGroupView,
} from '../../lib/plan-norms-view.util';
import {
    PLANS_BY_DAY_HINTS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';
import { PlanNormAddForm } from './PlanNormAddForm';
import { PlanNormHistoryDialog } from './PlanNormHistoryDialog';
import { PlanNormRow } from './PlanNormRow';

const T = PLANS_BY_DAY_TEXT.norms;

interface PlanNormsCardProps {
    /** Включённые показатели с названиями портала (для новых норм). */
    indicators: readonly { code: string; name: string }[];
    employees: readonly PlanEmployee[];
    /** Можно задавать и удалять нормы «для всех». */
    allowCommon: boolean;
}

/**
 * «Нормы»: показатель × сотрудник (или «все») — действующее значение, срок
 * и дата начала, ближайшая будущая версия; история по клику; новая норма с
 * даты. Версии не правятся — план меняет новая версия. Строки — как
 * ответил сервер (нормы сотрудников не из своих отделов он не отдаёт).
 */
export const PlanNormsCard = ({
    indicators,
    employees,
    allowCommon,
}: PlanNormsCardProps) => {
    const norms = usePlanNorms();
    const [history, setHistory] = useState<PlanNormGroupView | null>(null);
    const list = norms.list;

    const names = useMemo(() => {
        const byCode = new Map(indicators.map(item => [item.code, item.name]));
        (list?.catalog ?? []).forEach(item => {
            if (!byCode.has(item.code)) byCode.set(item.code, item.defaultName);
        });
        return byCode;
    }, [indicators, list]);
    const employeeName = (userId: number | null): string =>
        userId === null
            ? T.allEmployees
            : (employees.find(item => item.userId === userId)?.name ??
              T.unknownEmployee(userId));
    const groups = useMemo(
        () =>
            groupPlanNorms(
                list?.norms ?? [],
                (list?.catalog ?? []).map(item => item.code),
            ),
        [list],
    );
    // История открыта — показываем свежие версии после удаления
    const openHistory = history
        ? (groups.find(group => group.key === history.key) ?? null)
        : null;
    const titleOf = (group: PlanNormGroupView): string =>
        `${names.get(group.code) ?? group.code}, ${employeeName(group.userId)}`;

    return (
        <SectionCard title={T.title} density="compact">
            <p className="text-xs text-muted-foreground">
                {PLANS_BY_DAY_HINTS.norm}
            </p>
            {norms.status === 'loading' && (
                <p className="text-sm text-muted-foreground">
                    {PLANS_BY_DAY_TEXT.calendar.loading}
                </p>
            )}
            {norms.error && (
                <p className="text-sm text-destructive">{norms.error}</p>
            )}
            {norms.status === 'ready' && groups.length === 0 && (
                <p className="text-sm text-muted-foreground">{T.empty}</p>
            )}
            {groups.length > 0 && (
                <div className="max-h-[50vh] overflow-auto">
                    <table className="w-full text-sm">
                        <thead className="text-xs text-muted-foreground">
                            <tr>
                                <th
                                    scope="col"
                                    className="text-left font-normal"
                                >
                                    {T.indicator}
                                </th>
                                <th
                                    scope="col"
                                    className="text-left font-normal"
                                >
                                    {T.employee}
                                </th>
                                <th
                                    scope="col"
                                    className="text-left font-normal"
                                >
                                    {T.value}
                                </th>
                                <th
                                    scope="col"
                                    className="text-left font-normal"
                                >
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
                                    indicatorName={
                                        names.get(group.code) ?? group.code
                                    }
                                    employeeName={employeeName(group.userId)}
                                    onHistory={setHistory}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {list && (
                <PlanNormAddForm
                    indicators={indicators}
                    employees={employees}
                    allowCommon={allowCommon}
                    today={list.today}
                    busy={norms.busy}
                    onAdd={norms.add}
                />
            )}
            <PlanNormHistoryDialog
                group={openHistory}
                title={openHistory ? titleOf(openHistory) : ''}
                busy={norms.busy}
                canEdit={
                    openHistory !== null &&
                    canEditNormGroup(openHistory, allowCommon)
                }
                onDelete={id => void norms.remove(id)}
                onClose={() => setHistory(null)}
            />
        </SectionCard>
    );
};
