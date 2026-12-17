import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type {
    PlanIndicatorConfig,
    PlanIndicatorMeta,
    PlansConfig,
    PlanTargetsByCode,
} from './index';
import type {
    PlanPeriodPlans,
    ReadyPlansByUser,
    ReadyPlansStatus,
} from './plans-by-day.types';
import { READY_PLANS_CACHE_LIMIT } from '../lib/plans-by-day.consts';
import { readyPlansByUser, readyPlansKey } from '../lib/ready-plans.util';

export type PlansLoadStatus = 'idle' | 'loading' | 'ready' | 'error';
export type PlansSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface PlansState {
    status: PlansLoadStatus;
    /** Каталог показателей (справочник с бэка). */
    catalog: PlanIndicatorMeta[];
    /** Портальный конфиг (включённость/имена/период-типы). */
    indicators: PlanIndicatorConfig[];
    /** Планы сотрудников: userId → (code → значение|null). */
    targetsByUser: Record<number, PlanTargetsByCode>;
    /** Статус сохранения из диалога настроек. */
    saveStatus: PlansSaveStatus;
    saveError: string | null;
    /**
     * Планы по дням включены на портале (report_plans_by_day): план считает
     * бэк, фронт берёт готовые числа (readyPlans), цели из полей не читает.
     */
    byDay: boolean;
    /** Готовые планы периодов: ключ «from|to» → сотрудник → код → план. */
    readyPlans: Record<string, ReadyPlansByUser>;
    /** Порядок ключей readyPlans — старые вытесняются сверх предела. */
    readyPlansOrder: string[];
    /**
     * Дозапросы готовых планов (ручка period): ключ «from|to» → сотрудник →
     * идёт или упал. Упал — ячейки пишут «планы не загрузились», а не
     * «план не задан». Ни записи плана, ни статуса — план неизвестен:
     * «загружаем» (readyPlanGap).
     */
    readyPlansStatus: Record<string, Record<number, ReadyPlansStatus>>;
    /**
     * Последняя попытка дозапроса готовых планов: ключ «from|to» →
     * сотрудник → время (мс). Упавших повторяем не чаще раза в
     * READY_PLANS_RETRY_COOLDOWN_MS — отметка в сторе, а не в компоненте,
     * поэтому новое монтирование секции не даёт новый повтор.
     */
    readyPlansTriedAt: Record<string, Record<number, number>>;
    /**
     * Поколение готовых планов: растёт при каждом сбросе (правка норм или
     * дней — readyPlansCleared). Ответ дозапроса, начатого в прежнем
     * поколении, посчитан по старым нормам — ensureReadyPlans его
     * отбрасывает, а запрос нового поколения старым не блокируется.
     */
    readyPlansGeneration: number;
    /**
     * Версия норм: растёт после каждой успешной правки норм (добавили или
     * удалили версию — planNormsChanged). Календарь месяца перечитывается
     * по ней: план дня считается по нормам. Правки дней её не меняют —
     * календарь перечитывает себя сам.
     */
    planNormsRevision: number;
}

const initialState: PlansState = {
    status: 'idle',
    catalog: [],
    indicators: [],
    targetsByUser: {},
    saveStatus: 'idle',
    saveError: null,
    byDay: false,
    readyPlans: {},
    readyPlansOrder: [],
    readyPlansStatus: {},
    readyPlansTriedAt: {},
    readyPlansGeneration: 0,
    planNormsRevision: 0,
};

/**
 * Планы руководителя: каталог+конфиг портала и цели сотрудников
 * (из Bitrix user-полей). Достижение НЕ хранится — считается селекторами/
 * утилями из данных отчётов при рендере.
 */
const plansSlice = createSlice({
    name: 'plans',
    initialState,
    reducers: {
        loading: (state: PlansState) => {
            state.status = 'loading';
        },
        ready: (
            state: PlansState,
            action: PayloadAction<{
                catalog: PlanIndicatorMeta[];
                config: PlansConfig;
                targetsByUser: Record<number, PlanTargetsByCode>;
                byDay: boolean;
            }>,
        ) => {
            state.status = 'ready';
            state.byDay = action.payload.byDay;
            state.catalog = action.payload.catalog;
            state.indicators = action.payload.config.indicators;
            state.targetsByUser = action.payload.targetsByUser;
        },
        error: (state: PlansState) => {
            state.status = 'error';
        },
        saving: (state: PlansState) => {
            state.saveStatus = 'saving';
            state.saveError = null;
        },
        saved: (
            state: PlansState,
            action: PayloadAction<{
                config: PlansConfig;
                targetsByUser: Record<number, PlanTargetsByCode>;
            }>,
        ) => {
            state.saveStatus = 'saved';
            state.indicators = action.payload.config.indicators;
            state.targetsByUser = action.payload.targetsByUser;
        },
        saveError: (state: PlansState, action: PayloadAction<string>) => {
            state.saveStatus = 'error';
            state.saveError = action.payload;
        },
        resetSaveStatus: (state: PlansState) => {
            state.saveStatus = 'idle';
            state.saveError = null;
        },
        /**
         * Готовые планы периода (ответ отчёта, ручка period): сотрудники
         * периода добавляются к уже лежащим (известные — заменяются).
         */
        readyPlansReceived: (
            state: PlansState,
            action: PayloadAction<PlanPeriodPlans>,
        ) => {
            const key = readyPlansKey(action.payload.from, action.payload.to);
            state.readyPlans[key] = {
                ...(state.readyPlans[key] ?? {}),
                ...readyPlansByUser(action.payload),
            };
            state.readyPlansOrder = [
                ...state.readyPlansOrder.filter(item => item !== key),
                key,
            ];
            while (state.readyPlansOrder.length > READY_PLANS_CACHE_LIMIT) {
                const oldest = state.readyPlansOrder.shift();
                if (oldest === undefined) continue;
                delete state.readyPlans[oldest];
                delete state.readyPlansStatus[oldest];
                delete state.readyPlansTriedAt[oldest];
            }
        },
        /** Нормы поправили (добавили или удалили версию): новая версия норм. */
        planNormsChanged: (state: PlansState) => {
            state.planNormsRevision += 1;
        },
        /**
         * Нормы или дни поправили — готовые планы устарели. Новое поколение:
         * ответы дозапросов, ушедших до правки, в стор уже не лягут.
         */
        readyPlansCleared: (state: PlansState) => {
            state.readyPlans = {};
            state.readyPlansOrder = [];
            state.readyPlansStatus = {};
            state.readyPlansTriedAt = {};
            state.readyPlansGeneration += 1;
        },
        /**
         * Дозапрос готовых планов сотрудников периода начат в момент at:
         * отметка попытки; статус — loading, кроме упавших: на повторе они
         * остаются failed, чтобы показ («планы не загрузились», секция
         * сотрудника) не мигал между «загружаем» и «не загрузились».
         */
        readyPlansRequested: (
            state: PlansState,
            action: PayloadAction<{
                from: string;
                to: string;
                userIds: readonly number[];
                at: number;
            }>,
        ) => {
            const { from, to, userIds, at } = action.payload;
            const key = readyPlansKey(from, to);
            const status = { ...(state.readyPlansStatus[key] ?? {}) };
            const triedAt = { ...(state.readyPlansTriedAt[key] ?? {}) };
            userIds.forEach(userId => {
                triedAt[userId] = at;
                if (status[userId] !== 'failed') status[userId] = 'loading';
            });
            state.readyPlansStatus[key] = status;
            state.readyPlansTriedAt[key] = triedAt;
        },
        /**
         * Дозапрос готовых планов сотрудников периода упал (failed) или
         * закончен (null — статус снят).
         */
        readyPlansStatusChanged: (
            state: PlansState,
            action: PayloadAction<{
                from: string;
                to: string;
                userIds: readonly number[];
                status: ReadyPlansStatus | null;
            }>,
        ) => {
            const { from, to, userIds, status } = action.payload;
            const key = readyPlansKey(from, to);
            const byUser = { ...(state.readyPlansStatus[key] ?? {}) };
            userIds.forEach(userId => {
                if (status) byUser[userId] = status;
                else delete byUser[userId];
            });
            if (Object.keys(byUser).length) {
                state.readyPlansStatus[key] = byUser;
            } else {
                delete state.readyPlansStatus[key];
            }
        },
    },
});

export const plansReducer = plansSlice.reducer;
export const plansActions = plansSlice.actions;
