import { eventLabelKey, planLabelKey } from '@/modules/shared/lib/indicator-labels';
import { DECISION_CALL_KPI_CODES } from '@/modules/shared/lib/merged-actions.util';

/** Код планового показателя «Звонки по решению» (факт — «Звонок по решению»). */
export const DECISION_CALLS_PLAN_CODE = 'decision_calls';

/**
 * Ключи своих названий, которые есть в каталоге только при включённых
 * отдельных колонках звонков по решению: обе колонки и колонка их плана.
 */
export const DECISION_CALL_LABEL_KEYS: ReadonlySet<string> = new Set([
    ...DECISION_CALL_KPI_CODES.map(eventLabelKey),
    planLabelKey(DECISION_CALLS_PLAN_CODE),
]);
