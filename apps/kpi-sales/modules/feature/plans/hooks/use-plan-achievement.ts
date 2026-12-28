'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    financeEmployeeName,
    type FinanceClosedEmployee,
} from '@/modules/entities/finance';
// Прямые пути до селекторов, не барели: те тянут UI.
import { selectTeamAirtimeStatus } from '@/modules/entities/airtime/model/airtime.selectors';
import {
    selectCallingsSourceStatus,
    selectEventsSourceStatus,
} from '@/modules/feature/report-flow/model/report-source-status.selectors';
import {
    buildUserAchievementCells,
    EnabledPlanIndicator,
    PlanAchievementRow,
    planExpectedShare,
} from '../lib/plan-achievement.util';
import { planFactGaps, type PlanFactSources } from '../lib/plan-fact.util';
import {
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
} from '../model/plans.selectors';
import { useEnsureReadyPlans } from './use-ensure-ready-plans';

export interface UsePlanAchievementResult {
    rows: PlanAchievementRow[];
    /** Ожидаемая доля выполнения к «сейчас» (риска прогресс-баров). */
    expected: number;
    from: string;
    to: string;
}

/**
 * Достижение планов для набора сотрудников: факты из уже загруженных
 * слайсов (report/callings/airtime/finance), план пересчитан на выбранный
 * период отчёта. Пользователи без имён в отчёте берутся из структуры.
 *
 * Финансовый факт одного сотрудника (страница сотрудника) — из его же
 * отчёта закрытых продаж (state.finance.userFinance), того самого, что
 * питает плитку «Сделок»: иначе на одной странице выходило «Сделок 2» при
 * «Продажи (шт) 0», когда командный отчёт не грузили или он устарел.
 * Для командного вида — командный отчёт (state.finance.closed).
 *
 * Факты событий и звонков — только когда их данные пришли по действующему
 * фильтру (selectEventsSourceStatus / selectCallingsSourceStatus). Пока
 * источник грузится, запрос запланирован или упал, факт его показателей —
 * null («—», с причиной factGap: грузится / не загрузился), а не 0: после
 * смены ключа звонки очищены, и «0 %» висел бы на месте загрузки.
 */
export const usePlanAchievement = (
    indicators: EnabledPlanIndicator[],
    userIds: number[],
): UsePlanAchievementResult => {
    const from = useAppSelector(state => state.report.date.from);
    const to = useAppSelector(state => state.report.date.to);
    const report = useAppSelector(state => state.report.report);
    const callings = useAppSelector(state => state.callingStatistics.items);
    const airtime = useAppSelector(state => state.airtime.team.data);
    const closedEmployees = useAppSelector(
        state => state.finance.closed.report?.employees,
    );
    const singleUserId = userIds.length === 1 ? userIds[0] : undefined;
    const userFinanceEmployees = useAppSelector(state =>
        singleUserId !== undefined &&
        state.finance.userFinance.userId === singleUserId
            ? state.finance.userFinance.report?.employees
            : undefined,
    );
    const targetsByUser = useAppSelector(state => state.plans.targetsByUser);
    // Планы по дням: готовые числа периода (нет — по-старому из целей)
    const plansByDay = useAppSelector(state =>
        selectPlansByDayFor(state, from, to),
    );
    // Дозапрос планов идёт или упал — «загружаем» / «планы не загрузились»
    const planStatus = useAppSelector(state =>
        selectReadyPlansStatusFor(state, from, to),
    );
    useEnsureReadyPlans(userIds, from, to);
    const departmentItems = useAppSelector(state => state.department.items);
    const eventsStatus = useAppSelector(selectEventsSourceStatus);
    const callingsStatus = useAppSelector(selectCallingsSourceStatus);
    const airtimeStatus = useAppSelector(selectTeamAirtimeStatus);
    const gaps = useMemo(
        () =>
            planFactGaps({
                kpi: eventsStatus,
                calling: callingsStatus,
                airtime: airtimeStatus,
            }),
        [eventsStatus, callingsStatus, airtimeStatus],
    );

    return useMemo(() => {
        const financeEmployees: FinanceClosedEmployee[] =
            userFinanceEmployees ?? closedEmployees ?? [];
        const sources: PlanFactSources = {
            report,
            callings: callings ?? [],
            airtime: airtime ?? null,
            financeEmployees,
            gaps,
        };
        const nameOf = (userId: number): string => {
            const fromReport = report.find(
                item => Number(item.user.ID) === userId,
            );
            return (
                fromReport?.userName ||
                financeEmployeeName(departmentItems, userId)
            );
        };

        const rows: PlanAchievementRow[] = userIds.map(userId => ({
            userId,
            userName: nameOf(userId),
            cells: buildUserAchievementCells(
                indicators,
                targetsByUser[userId],
                sources,
                userId,
                from,
                to,
                plansByDay,
                planStatus,
            ),
        }));

        return { rows, expected: planExpectedShare(from, to), from, to };
    }, [
        indicators,
        userIds,
        report,
        callings,
        airtime,
        closedEmployees,
        userFinanceEmployees,
        targetsByUser,
        plansByDay,
        planStatus,
        departmentItems,
        from,
        to,
        gaps,
    ]);
};
