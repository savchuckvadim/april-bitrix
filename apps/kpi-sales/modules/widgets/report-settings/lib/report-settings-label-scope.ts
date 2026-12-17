import { eventLabelKey, INDICATOR_LABEL_PREFIX } from '@/modules/shared/lib/indicator-labels';
import { isKpiBreakdownCode } from '@/modules/shared/lib/kpi-breakdown-codes.util';
import {
    DUE_KPI_CODES,
    TASKS_OVERDUE_KPI_CODE,
} from '@/modules/shared/lib/merged-actions.util';
import { DECISION_CALL_LABEL_KEYS } from '../consts/report-settings-decision-calls.consts';
import {
    breakdownColumnCodes,
    type ReportSettingsBreakdownsForm,
} from './report-settings-breakdowns';
import { tagIndicatorLabelInScope } from './report-settings-tag-indicators';

/**
 * Какие свои названия показателей есть на портале при флагах формы: у
 * колонок, которые бэк отдаёт только при настройке, ключ своего названия
 * уходит лишь при включённой настройке. Иначе колонки нет, а бэк без неё
 * отклонил бы весь набор (или молча отбросил бы название).
 */

/** Ключи своих названий показателей «К исполнению» (`ev:<код>`). */
const DUE_LABEL_KEYS: ReadonlySet<string> = new Set(DUE_KPI_CODES.map(eventLabelKey));

const TASKS_OVERDUE_LABEL_KEY = eventLabelKey(TASKS_OVERDUE_KPI_CODE);

/** Флаги и состав колонок формы, от которых зависит, есть ли показатель на портале. */
export interface IndicatorSwitches extends ReportSettingsBreakdownsForm {
    dueEnabled: boolean;
    decisionCallsEnabled: boolean;
}

/** Код события из ключа своего названия (`ev:<код>`); не событие — null. */
const eventCodeOf = (key: string): string | null =>
    key.startsWith(INDICATOR_LABEL_PREFIX.event)
        ? key.slice(INDICATOR_LABEL_PREFIX.event.length)
        : null;

/**
 * Проверка ключа своего названия: колонка есть при флагах формы. Подколонка
 * есть, только если форма её даёт (признак с этим показателем или разрез).
 */
export const createLabelScope = (switches: IndicatorSwitches): ((key: string) => boolean) => {
    const breakdownCodes = breakdownColumnCodes(switches);
    return key => {
        if (!switches.dueEnabled && DUE_LABEL_KEYS.has(key)) return false;
        if (!switches.decisionCallsEnabled && DECISION_CALL_LABEL_KEYS.has(key)) return false;
        if (!switches.tasksOverdueEnabled && key === TASKS_OVERDUE_LABEL_KEY) return false;
        // Колонки «Взято в работу» (с разрезом) и «На решение» и их планы —
        // по своим переключателям.
        const tagIndicator = tagIndicatorLabelInScope(switches, key);
        if (tagIndicator !== null) return tagIndicator;
        const code = eventCodeOf(key);
        return code === null || !isKpiBreakdownCode(code) || breakdownCodes.has(code);
    };
};
