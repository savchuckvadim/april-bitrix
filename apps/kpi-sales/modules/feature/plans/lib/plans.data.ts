/**
 * Данные/форматтеры фичи планов (данные отдельно от UI — правило репо).
 */
import type { LiquidProgressTone } from '@workspace/april-ui';
import type { PlanPeriodType, PlanUnit } from '../model';

/**
 * blockId блока «Планы» (ReportBlockWrapper): его тумблер показать/скрыть —
 * единственная настройка планов у рядового; той же видимостью гейтятся
 * план-аннотации таблиц и планы в Excel.
 */
export const PLANS_BLOCK_ID = 'plans';

/** Раздел «Настроек отчёта», куда ведёт кнопка «Планы» в шапке отчёта. */
export const PLANS_SETTINGS_SECTION = 'plans';

/** Подсказки ячейки плана без факта: данные грузятся / не загрузились. */
export const PLAN_FACT_GAP_HINT = {
    pending: 'Факт появится, когда загрузятся данные за период',
    failed: 'Данные за период не загрузились — нажмите «Повторить» над отчётом',
} as const;

/** Подписи период-типов задания плана. */
export const PLAN_PERIOD_LABELS: Record<PlanPeriodType, string> = {
    month: 'на месяц',
    quarter: 'на квартал',
    year: 'на год',
};

/**
 * План для показа — целое. Меньше единицы (2 продажи в месяц — это 0,1 в
 * день) — с одним знаком: «0» читался бы как «плана нет».
 */
export const roundPlan = (plan: number): number =>
    plan > 0 && plan < 1
        ? Math.max(Math.round(plan * 10) / 10, 0.1)
        : Math.round(plan);

/**
 * Есть ли смысл в проценте выполнения: план хотя бы единица. При плане 0,1
 * одна продажа за день дала бы «1000 %», при нуле (выходной) процента нет.
 */
export const hasPlanPercent = (plan: number): boolean => plan >= 1;

/** Формат значения по единице показателя. */
export const formatPlanValue = (
    value: number | null,
    unit: PlanUnit,
): string => {
    if (value === null) return '—';
    const rounded = unit === 'count' ? roundPlan(value) : Math.round(value);
    if (unit === 'money') return `${rounded.toLocaleString('ru-RU')} ₽`;
    if (unit === 'minutes') return `${rounded.toLocaleString('ru-RU')} мин`;
    return rounded.toLocaleString('ru-RU');
};

/** Достижение в процентах (доля 0.84 → «84%»). */
export const formatPlanPercent = (percent: number | null): string =>
    percent === null ? '—' : `${Math.round(percent * 100)}%`;

/**
 * Тон прогресса: выполнен/опережает ожидание — success; отстаёт от
 * ожидаемого темпа умеренно — warning; сильное отставание — destructive.
 */
export const planTone = (
    percent: number | null,
    expected: number,
): LiquidProgressTone => {
    if (percent === null) return 'warning';
    if (percent >= 1 || percent >= expected) return 'success';
    return percent >= expected * 0.7 ? 'warning' : 'destructive';
};
