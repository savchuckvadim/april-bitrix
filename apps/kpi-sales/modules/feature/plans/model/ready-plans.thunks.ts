import type { AppThunk } from '@/modules/app/model/store';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import {
    completeReadyPlans,
    readyPlansToRequest,
} from '../lib/ready-plans-request.util';
import { pickReadyPlans, readyPlansKey } from '../lib/ready-plans.util';
import { waitAtMost } from '../lib/wait-at-most.util';
import type { ReadyPlansStatus } from './plans-by-day.types';
import { plansActions } from './plans-slice';
import {
    selectCanEnsureReadyPlans,
    selectPlansRequesterUserId,
} from './plans.selectors';

const helper = new PlansByDayHelper();

/** Дозапрос готовых планов в полёте. */
interface ReadyPlansRequest {
    /** Ключ периода «from|to». */
    periodKey: string;
    /** Поколение готовых планов на старте запроса (readyPlansGeneration). */
    generation: number;
    userIds: readonly number[];
    /** Запрос закончен — ответом или сбоем. */
    done: Promise<void>;
}

/**
 * Дозапросы в полёте по ключу «поколение:период:сотрудники»: повторный
 * такой же не уходит. Поколение в ключе — после правки норм запрос по тому
 * же набору уходит сразу, не дожидаясь устаревшего.
 */
const inFlight = new Map<string, ReadyPlansRequest>();

/** Для тестов: забыть запросы в полёте. */
export const resetReadyPlansRequests = (): void => inFlight.clear();

/**
 * Ответ KPI-отчёта или WS-событие «готово»: поле `plans` (готовые планы
 * периода при планах по дням) — в стор. Нет поля — ничего.
 */
export const receiveReportPlans =
    (payload: unknown): AppThunk =>
    dispatch => {
        const plans = pickReadyPlans(payload);
        if (plans) dispatch(plansActions.readyPlansReceived(plans));
    };

/**
 * Дозапросить готовые планы периода для сотрудников, которых ещё нет в
 * сторе (дайджест — план на день, отчёт сотрудника, после правки норм).
 * Только при планах по дням; на публичной странице и при выключенных —
 * ни одного запроса. Статус дозапроса — в сторе (readyPlansStatus):
 * идёт — loading, упал — failed (ячейки пишут «планы не загрузились», а
 * не «план не задан»), пришёл — статус снят. Кого бэк в ответе не вернул,
 * тот пришёл без планов (completeReadyPlans): «план не задан», а не вечное
 * «загружаем».
 *
 * Кого спрашивать — readyPlansToRequest: уже идущий дозапрос не
 * дублируется, упавший повторяется не чаще раза в
 * READY_PLANS_RETRY_COOLDOWN_MS по отметке попытки в сторе (не по жизни
 * компонента). На повторе упавшие остаются failed — показ не мигает.
 *
 * Правка норм за время запроса (readyPlansCleared сменил поколение): ответ
 * посчитан по старым нормам — не пишем ни его, ни статус. Сотрудники
 * остаются неизвестными, и их спрашивают заново (useEnsureReadyPlans).
 */
export const ensureReadyPlans =
    (
        userIds: readonly number[],
        from: string,
        to: string,
    ): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const requesterUserId = selectPlansRequesterUserId(state);
        if (!selectCanEnsureReadyPlans(state) || !requesterUserId) return;
        if (!from || !to) return;
        const { domain } = state.app;
        const key = readyPlansKey(from, to);
        const now = Date.now();
        const missing = readyPlansToRequest(
            userIds,
            {
                known: state.plans.readyPlans[key] ?? {},
                status: state.plans.readyPlansStatus[key] ?? {},
                triedAt: state.plans.readyPlansTriedAt[key] ?? {},
            },
            now,
        );
        if (!missing.length) return;
        const generation = state.plans.readyPlansGeneration;
        const requestKey = `${generation}:${key}:${missing.join(',')}`;
        if (inFlight.has(requestKey)) return;
        const isCurrent = () =>
            getState().plans.readyPlansGeneration === generation;
        const mark = (next: ReadyPlansStatus | null) =>
            dispatch(
                plansActions.readyPlansStatusChanged({
                    from,
                    to,
                    userIds: missing,
                    status: next,
                }),
            );
        dispatch(
            plansActions.readyPlansRequested({
                from,
                to,
                userIds: missing,
                at: now,
            }),
        );
        const request = async (): Promise<void> => {
            try {
                const response = await helper.period(
                    { domain, requesterUserId },
                    missing,
                    from,
                    to,
                );
                if (!isCurrent()) return;
                const plans = response.enabled
                    ? (response.plans ?? null)
                    : null;
                dispatch(
                    plansActions.readyPlansReceived(
                        completeReadyPlans(plans, from, to, missing),
                    ),
                );
                mark(null);
            } catch {
                // План не пришёл: ячейки скажут «планы не загрузились»;
                // повтор — при следующем обращении, но не раньше окна повтора.
                if (isCurrent()) mark('failed');
            }
        };
        const done = request().finally(() => inFlight.delete(requestKey));
        inFlight.set(requestKey, {
            periodKey: key,
            generation,
            userIds: missing,
            done,
        });
        await done;
    };

/**
 * Дождаться готовых планов периода для userIds (выгрузка Excel):
 * дозапросить недостающих (ensureReadyPlans) и дождаться идущих дозапросов
 * этих сотрудников в текущем поколении — и начатых экранами
 * (useEnsureReadyPlans), — но не дольше timeoutMs. Кто так и остался
 * неизвестным (ручка упала, не успела), тот виден по стору (readyPlanGap):
 * решает вызывающий.
 */
export const waitReadyPlans =
    (
        userIds: readonly number[],
        from: string,
        to: string,
        timeoutMs: number,
    ): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        void dispatch(ensureReadyPlans(userIds, from, to));
        const generation = getState().plans.readyPlansGeneration;
        const periodKey = readyPlansKey(from, to);
        const wanted = new Set(userIds);
        const pending = [...inFlight.values()]
            .filter(
                request =>
                    request.periodKey === periodKey &&
                    request.generation === generation &&
                    request.userIds.some(userId => wanted.has(userId)),
            )
            .map(request => request.done);
        if (pending.length) await waitAtMost(Promise.all(pending), timeoutMs);
    };
