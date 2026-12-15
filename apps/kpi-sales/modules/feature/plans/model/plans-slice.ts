import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type {
    PlanIndicatorConfig,
    PlanIndicatorMeta,
    PlansConfig,
    PlanTargetsByCode,
} from './index';
import type { PlanPeriodPlans, ReadyPlansByUser } from './plans-by-day.types';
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
                if (oldest !== undefined) delete state.readyPlans[oldest];
            }
        },
        /** Нормы или дни поправили — готовые планы устарели. */
        readyPlansCleared: (state: PlansState) => {
            state.readyPlans = {};
            state.readyPlansOrder = [];
        },
    },
});

export const plansReducer = plansSlice.reducer;
export const plansActions = plansSlice.actions;
