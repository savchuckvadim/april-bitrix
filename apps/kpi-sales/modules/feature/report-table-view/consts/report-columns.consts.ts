import type { StaticFilterInnerCode } from '@/modules/entities/report/model/types/report/report-type';
import type { CallingBucketId } from '@/modules/shared/lib/indicator-labels';
import type { KpiClientTypeBucket } from '@/modules/shared/lib/kpi-breakdown-codes.util';
import type { ReportColumnIconCode } from './report-table-view.consts';

/**
 * Каталог колонок таблиц отчёта для вида шапки: группа колонки (подпись
 * над колонками в двухуровневой шапке), короткое название и иконка по
 * умолчанию. Только по кодам (innerCode события, id бакета звонков, код
 * корзины типа клиента), никогда по названиям: портал переименовывает
 * показатели своими названиями, коды не меняются. Новая колонка отчёта без
 * записи здесь — ошибка компиляции (satisfies Record по всем кодам).
 */

/** Группы колонок двухуровневой шапки. */
export const REPORT_COLUMN_GROUP = {
    communications: 'communications',
    due: 'due',
    call: 'call',
    site: 'site',
    presentation: 'presentation',
    presentationUniq: 'presentation_uniq',
    presentationContactUniq: 'presentation_contact_uniq',
    documents: 'documents',
    outcomes: 'outcomes',
    calls: 'calls',
    airtime: 'airtime',
    takenToWork: 'taken_to_work',
    decision: 'decision',
    tasks: 'tasks',
} as const;

export type ReportColumnGroup =
    (typeof REPORT_COLUMN_GROUP)[keyof typeof REPORT_COLUMN_GROUP];

/** Колонка в каталоге: группа (null — вне групп), короткое название, иконка. */
export interface ReportColumnSpec {
    group: ReportColumnGroup | null;
    short: string;
    icon: ReportColumnIconCode;
}

const G = REPORT_COLUMN_GROUP;

const spec = (
    group: ReportColumnGroup | null,
    short: string,
    icon: ReportColumnIconCode,
): ReportColumnSpec => ({ group, short, icon });

/** Действия события одной группы: запланирован, просрочен, факт, перенос, не состоялся. */
const eventActions = (
    group: ReportColumnGroup,
    fact: ReportColumnIconCode,
) => ({
    plan: spec(group, 'Назначено', 'scheduled'),
    expired: spec(group, 'Просрочен', 'expired'),
    done: spec(group, 'Факт', fact),
    pound: spec(group, 'Перенос', 'pound'),
    fail: spec(group, 'Не состоялся', 'notHeld'),
});

const CALL = eventActions(G.call, 'call');
const PRESENTATION = eventActions(G.presentation, 'presentation');
const PRESENTATION_UNIQ = eventActions(G.presentationUniq, 'presentation');

/** Колонки событий отчёта по innerCode. */
export const REPORT_EVENT_COLUMNS = {
    result_communication_plan: spec(G.communications, 'Назначено', 'scheduled'),
    result_communication_done: spec(G.communications, 'Факт', 'communications'),
    result_communication_due: spec(G.due, 'Всего', 'due'),
    call_due: spec(G.due, 'Звонки', 'call'),
    site_due: spec(G.due, 'Заявки', 'site'),
    presentation_due: spec(G.due, 'Презентации', 'presentation'),
    call_plan: CALL.plan,
    call_expired: CALL.expired,
    call_done: CALL.done,
    call_pound: CALL.pound,
    call_act_noresult_fail: CALL.fail,
    call_in_progress_plan: spec(G.call, 'Назначено по решению', 'scheduled'),
    call_in_progress_done: spec(G.call, 'По решению', 'call'),
    site_plan: spec(G.site, 'Назначено', 'scheduled'),
    site_done: spec(G.site, 'Факт', 'site'),
    presentation_plan: PRESENTATION.plan,
    presentation_expired: PRESENTATION.expired,
    presentation_done: PRESENTATION.done,
    presentation_pound: PRESENTATION.pound,
    presentation_act_noresult_fail: PRESENTATION.fail,
    presentation_contact_uniq_plan: spec(
        G.presentationContactUniq,
        'Назначено',
        'scheduled',
    ),
    presentation_contact_uniq_done: spec(
        G.presentationContactUniq,
        'Факт',
        'presentation',
    ),
    presentation_uniq_plan: PRESENTATION_UNIQ.plan,
    presentation_uniq_expired: PRESENTATION_UNIQ.expired,
    presentation_uniq_done: PRESENTATION_UNIQ.done,
    presentation_uniq_pound: PRESENTATION_UNIQ.pound,
    presentation_uniq_act_noresult_fail: PRESENTATION_UNIQ.fail,
    ev_offer_act_send: spec(G.documents, 'КП', 'document'),
    ev_offer_pres_act_send: spec(G.documents, 'КП (през.)', 'document'),
    ev_invoice_act_send: spec(G.documents, 'Счёт', 'document'),
    ev_invoice_pres_act_send: spec(G.documents, 'Счёт (през.)', 'document'),
    ev_contract_act_send: spec(G.documents, 'Договор', 'document'),
    ev_supply_done: spec(G.outcomes, 'Поставка', 'supply'),
    ev_success_done: spec(G.outcomes, 'Продажа', 'sale'),
    ev_fail_done: spec(G.outcomes, 'Отказ', 'fail'),
    tasks_overdue: spec(G.tasks, 'Просрочено', 'tasks'),
    taken_to_work: spec(G.takenToWork, 'Всего', 'tag'),
    sent_to_decision: spec(G.decision, 'Факт', 'tag'),
} as const satisfies Record<StaticFilterInnerCode, ReportColumnSpec>;

/** Бакеты статистики звонков по длительности. */
export const REPORT_CALLING_COLUMNS = {
    all: spec(G.calls, 'Наборы', 'call'),
    '30': spec(G.calls, '> 30 с', 'duration'),
    '60': spec(G.calls, '> 1 мин', 'duration'),
    '180': spec(G.calls, '> 3 мин', 'duration'),
    '300': spec(G.calls, '> 5 мин', 'duration'),
    '600': spec(G.calls, '> 10 мин', 'duration'),
} as const satisfies Record<CallingBucketId, ReportColumnSpec>;

/** Колонка «Эфирное время» объединённого отчёта (AIRTIME_COLUMN_CODE). */
export const REPORT_AIRTIME_COLUMN: ReportColumnSpec = spec(
    G.airtime,
    'Факт',
    'duration',
);

/** Подколонки разреза по типу клиента: короткое название и иконка корзины. */
export const REPORT_BUCKET_COLUMNS = {
    state: { short: 'бюджет', icon: 'budget' },
    commerc: { short: 'коммерсы', icon: 'commerce' },
    other: { short: 'прочие', icon: 'other' },
    unset: { short: 'тип не задан', icon: 'unset' },
} as const satisfies Record<
    KpiClientTypeBucket,
    { short: string; icon: ReportColumnIconCode }
>;

/** Колонка плана (`plan:<код>`, блок «Планы») — план к показателю справа от неё. */
export const REPORT_PLAN_COLUMN = {
    short: 'План',
    icon: 'target',
} as const satisfies {
    short: string;
    icon: ReportColumnIconCode;
};

/** Подколонка признака «в т. ч. <признак>». */
export const REPORT_TAG_COLUMN_ICON: ReportColumnIconCode = 'tag';

/** Начало подписи подколонки признака в данных: «<показатель> в т. ч. <признак>». */
export const REPORT_TAG_NAME_MARK = ' в т. ч. ';
