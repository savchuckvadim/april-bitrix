'use client';

import { useMemo, useState } from 'react';
import { SectionCard } from '@workspace/april-ui';
import type { PlanEmployee } from '../../hooks/use-plan-employees';
import { usePlanNorms } from '../../hooks/use-plan-norms';
import { planNormsNow } from '../../lib/plan-norms-now.util';
import {
    canEditNormGroup,
    groupPlanNorms,
    type PlanNormGroupView,
} from '../../lib/plan-norms-view.util';
import {
    PLANS_BY_DAY_HINTS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';
import { PlanCommonNormDialog } from './PlanCommonNormDialog';
import { PlanNormAddForm } from './PlanNormAddForm';
import { PlanNormHistoryDialog } from './PlanNormHistoryDialog';
import { PlanNormIndicatorNow } from './PlanNormIndicatorNow';
import { PlanNormsHistory } from './PlanNormsHistory';

const T = PLANS_BY_DAY_TEXT.norms;

interface PlanNormsCardProps {
    /** Включённые показатели с названиями портала (для новых норм). */
    indicators: readonly { code: string; name: string }[];
    employees: readonly PlanEmployee[];
    /** Можно задавать и удалять нормы «для всех». */
    allowCommon: boolean;
}

/**
 * «Нормы»: по показателю — только то, что действует сейчас (норма «для
 * всех» одной строкой и её исключения, или действующие личные нормы),
 * будущие версии короткой строкой; «Одна норма для всех» — переход на
 * общую норму с исключениями. Вся история — свёрнута ниже. Версии не
 * правятся — план меняет новая версия. Строки — как ответил сервер (нормы
 * сотрудников не из своих отделов он не отдаёт).
 */
export const PlanNormsCard = ({
    indicators,
    employees,
    allowCommon,
}: PlanNormsCardProps) => {
    const norms = usePlanNorms();
    const [history, setHistory] = useState<PlanNormGroupView | null>(null);
    const [commonFor, setCommonFor] = useState<string | null>(null);
    const list = norms.list;

    const names = useMemo(() => {
        const byCode = new Map(indicators.map(item => [item.code, item.name]));
        (list?.catalog ?? []).forEach(item => {
            if (!byCode.has(item.code)) byCode.set(item.code, item.defaultName);
        });
        return byCode;
    }, [indicators, list]);
    const indicatorName = (code: string): string => names.get(code) ?? code;
    const employeeName = (userId: number | null): string =>
        userId === null
            ? T.allEmployees
            : (employees.find(item => item.userId === userId)?.name ??
              T.unknownEmployee(userId));
    const codeOrder = useMemo(
        () => (list?.catalog ?? []).map(item => item.code),
        [list],
    );
    const groups = useMemo(
        () => groupPlanNorms(list?.norms ?? [], codeOrder),
        [list, codeOrder],
    );
    const now = useMemo(
        () => (list ? planNormsNow(list, codeOrder) : []),
        [list, codeOrder],
    );
    // История открыта — показываем свежие версии после удаления
    const openHistory = history
        ? (groups.find(group => group.key === history.key) ?? null)
        : null;
    const remove = (id: string) => void norms.remove(id);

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
            {norms.error && commonFor === null && (
                <p className="text-sm text-destructive">{norms.error}</p>
            )}
            {norms.status === 'ready' && now.length === 0 && (
                <p className="text-sm text-muted-foreground">{T.empty}</p>
            )}
            {now.map(view => (
                <PlanNormIndicatorNow
                    key={view.code}
                    view={view}
                    name={indicatorName(view.code)}
                    employeeName={employeeName}
                    allowCommon={allowCommon}
                    busy={norms.busy}
                    onApplyCommon={setCommonFor}
                    onDelete={remove}
                />
            ))}
            {groups.length > 0 && (
                <PlanNormsHistory
                    groups={groups}
                    indicatorName={indicatorName}
                    employeeName={employeeName}
                    onHistory={setHistory}
                />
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
                title={
                    openHistory
                        ? `${indicatorName(openHistory.code)}, ${employeeName(openHistory.userId)}`
                        : ''
                }
                busy={norms.busy}
                canEdit={
                    openHistory !== null &&
                    canEditNormGroup(openHistory, allowCommon)
                }
                onDelete={remove}
                onClose={() => setHistory(null)}
            />
            {list && commonFor !== null && (
                <PlanCommonNormDialog
                    key={commonFor}
                    code={commonFor}
                    indicatorName={indicatorName(commonFor)}
                    today={list.today}
                    employeeName={employeeName}
                    busy={norms.busy}
                    serverError={norms.error}
                    onApply={norms.applyCommon}
                    onClose={() => setCommonFor(null)}
                />
            )}
        </SectionCard>
    );
};
