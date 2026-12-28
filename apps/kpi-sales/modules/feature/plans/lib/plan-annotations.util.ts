/**
 * План-аннотации для таблиц отчётов (вторая подстрока под значением,
 * канал planAnnotations RTable): «⌖ план · %». Ключи — те же, что у
 * данных таблиц: `${userId}:${innerCode}` (kpi/merged) и
 * `${userId}:${bucketId}` (звонки). Строятся только для показателей
 * соответствующего источника и только по видимым пользователям
 * (рядовой — только своя строка). У показателя с колонкой плана на этой
 * вкладке план уже виден колонкой — подстрока только «⌖ %». Факта ещё нет
 * (источник не готов) — подстроки нет: «⌖ 0 %» на месте загрузки врёт.
 * План меньше единицы (месячная норма за один день, выходной) — без
 * процента: «⌖ 2000 %» и «⌖ —» ничего не говорят (hasPlanPercent).
 */
import type { RTableAnnotation } from '@workspace/april-ui';
import type { PlanFactSource, PlanUnit } from '../model';
import {
    EnabledPlanIndicator,
    PlanAchievementRow,
} from './plan-achievement.util';
import {
    formatPlanPercent,
    formatPlanValue,
    hasPlanPercent,
    PLAN_PERIOD_LABELS,
    planTone,
} from './plans.data';

/** Токен-класс подстроки по тону достижения. */
const TONE_TEXT_CLASS: Record<string, string> = {
    success: 'text-success',
    warning: 'text-warning',
    destructive: 'text-destructive',
};

/** Подстрока под фактом; показывать нечего — null. */
const annotationText = (
    plan: number,
    percent: number | null,
    unit: PlanUnit,
    withColumn: boolean,
): string | null => {
    const parts = [
        ...(withColumn || plan <= 0 ? [] : [formatPlanValue(plan, unit)]),
        ...(hasPlanPercent(plan) ? [formatPlanPercent(percent)] : []),
    ];
    return parts.length ? `⌖ ${parts.join(' · ')}` : null;
};

/** Цвет подстроки: без процента судить о выполнении нечего — спокойный. */
const annotationClass = (
    plan: number,
    percent: number | null,
    expected: number,
): string =>
    (hasPlanPercent(plan)
        ? TONE_TEXT_CLASS[planTone(percent, expected)]
        : undefined) ?? 'text-muted-foreground';

/**
 * Карта план-аннотаций для источника (kpi → основные таблицы событий/
 * объединённого; calling → таблица звонков). planColumnCodes — коды
 * плановых показателей, у которых на вкладке есть колонка плана: их
 * подстрока — только процент, подсказка — полная.
 */
export const buildPlanAnnotations = (
    source: PlanFactSource,
    indicators: EnabledPlanIndicator[],
    rows: PlanAchievementRow[],
    expected: number,
    planColumnCodes: ReadonlySet<string> = new Set(),
): Map<string, RTableAnnotation> => {
    const annotations = new Map<string, RTableAnnotation>();
    indicators.forEach((indicator, index) => {
        if (indicator.factSource !== source) return;
        const withColumn = planColumnCodes.has(indicator.code);
        rows.forEach(row => {
            const cell = row.cells[index];
            if (!cell || cell.plan === null || cell.fact === null) return;
            const text = annotationText(
                cell.plan,
                cell.percent,
                indicator.unit,
                withColumn,
            );
            if (text === null) return;
            const done = hasPlanPercent(cell.plan)
                ? ` · выполнение ${formatPlanPercent(cell.percent)}`
                : '';
            annotations.set(`${row.userId}:${indicator.factKey}`, {
                text,
                className: annotationClass(cell.plan, cell.percent, expected),
                tooltip:
                    `План «${indicator.displayName}» (${PLAN_PERIOD_LABELS[indicator.periodType]}), ` +
                    `пересчитан на выбранный период: ${formatPlanValue(cell.plan, indicator.unit)}.\n` +
                    `Факт: ${formatPlanValue(cell.fact, indicator.unit)}${done}.\n` +
                    `Ожидаемый темп к сейчас: ${formatPlanPercent(expected)}.`,
            });
        });
    });
    return annotations;
};

/** Слияние план-аннотаций нескольких источников (kpi+calling для merged). */
export const mergePlanAnnotations = (
    ...maps: Map<string, RTableAnnotation>[]
): Map<string, RTableAnnotation> => {
    const merged = new Map<string, RTableAnnotation>();
    maps.forEach(map => map.forEach((value, key) => merged.set(key, value)));
    return merged;
};
