'use client';

import { useMemo, useState } from 'react';
import { SectionCard } from '@workspace/april-ui';
import type { PlanEmployee } from '../../hooks/use-plan-employees';
import { usePlanNorms } from '../../hooks/use-plan-norms';
import type { PlanCommonNormInitial } from '../../lib/plan-common-norm-form.util';
import {
    canApplyCommonNorm,
    planNormsNow,
} from '../../lib/plan-norms-now.util';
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

/** Открытое окно «Одна норма для всех»: показатель и значение подсказки. */
interface PlanCommonNormTarget {
    code: string;
    initial?: PlanCommonNormInitial;
}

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
 * общую норму с исключениями (только с сервером, который умеет
 * предпросмотр; у всех одинаковая личная — подсказка над показателем).
 * Вся история — свёрнута ниже. Версии не правятся — план меняет новая
 * версия. Строки — как ответил сервер (нормы сотрудников не из своих
 * отделов он не отдаёт).
 */
export const PlanNormsCard = ({
    indicators,
    employees,
    allowCommon,
}: PlanNormsCardProps) => {
    const norms = usePlanNorms();
    const [history, setHistory] = useState<PlanNormGroupView | null>(null);
    const [commonFor, setCommonFor] = useState<PlanCommonNormTarget | null>(
        null,
    );
    const list = norms.list;
    const canApplyCommon = canApplyCommonNorm(list, allowCommon);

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
    // Окно открыли — прежняя ошибка карточки уже не к месту; у окна
    // ошибка своя и в карточку не переходит. При закрытии не сбрасываем:
    // ошибка перечитки списка после применения должна остаться видна.
    const openCommon = (code: string, initial?: PlanCommonNormInitial) => {
        norms.clearError();
        setCommonFor({ code, initial });
    };
    const closeCommon = () => setCommonFor(null);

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
                    canApplyCommon={canApplyCommon}
                    busy={norms.busy}
                    onApplyCommon={openCommon}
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
                    key={commonFor.code}
                    code={commonFor.code}
                    indicatorName={indicatorName(commonFor.code)}
                    today={list.today}
                    initial={commonFor.initial}
                    employeeName={employeeName}
                    onApplied={norms.reload}
                    onClose={closeCommon}
                />
            )}
        </SectionCard>
    );
};
