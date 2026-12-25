/**
 * Справочники дневного дайджеста — данные отдельно от UI: метрики,
 * подписи групп/действий, стеки почасовых графиков. Имена типов и действий
 * с портала (catalog ответа) имеют приоритет над фолбэками отсюда.
 *
 * «Просрочено» (expired) в дайджесте не показываем: честной информации о
 * просрочке в списке нет (её пишут только хуки), решение владельца 14.10.
 */
import type { DigestTypeGroup } from '../model';

export type DigestMetricCode =
    | 'plannedAtStart'
    | 'tasksMorning'
    | 'tasksEver'
    | 'tasksNow'
    | 'tasksClosed'
    | 'worked'
    | 'done'
    | 'notHeld'
    | 'postponed'
    | 'planned'
    | 'plannedBeyond'
    | 'documents'
    | 'sales'
    | 'refusals'
    | 'resultRate'
    | 'planCompletion'
    | 'planResultRate'
    | 'callsCount'
    | 'airtimeMinutes';

export type DigestMetricKind = 'count' | 'percent' | 'minutes';

export interface DigestMetricDef {
    code: DigestMetricCode;
    label: string;
    /** Короткая подпись колонки таблицы. */
    short: string;
    hint: string;
    kind: DigestMetricKind;
    /** Минимальная база для участия в рейтинге (доли). */
    ratingMinBase?: number;
}

export const DIGEST_METRICS: readonly DigestMetricDef[] = [
    {
        code: 'plannedAtStart',
        label: 'Запланировано в CRM на день',
        short: 'План CRM',
        hint:
            'Записи KPI „запланирован“ и „перенос“ со сроком на этот день, сделанные до полуночи. ' +
            'Ночные заявки и задачи, поставленные в этот же день, сюда не входят — их видно в колонках задач.',
        kind: 'count',
    },
    {
        code: 'tasksMorning',
        label: 'Задачи с утра',
        short: 'С утра',
        hint: 'Задачи, открытые в начале рабочего дня со сроком на этот день.',
        kind: 'count',
    },
    {
        code: 'tasksEver',
        label: 'Задачи на день хоть раз',
        short: 'Хоть раз',
        hint: 'Задачи, срок которых хоть раз стоял на этот день, даже если потом перенесли.',
        kind: 'count',
    },
    {
        code: 'tasksNow',
        label: 'Задачи сейчас на день',
        short: 'Сейчас на день',
        hint: 'Задачи, срок которых сейчас в этом дне.',
        kind: 'count',
    },
    {
        code: 'tasksClosed',
        label: 'Задачи закрыто',
        short: 'Закрыто',
        hint: 'Задачи, закрытые в этот день, с любым сроком.',
        kind: 'count',
    },
    {
        code: 'worked',
        label: 'Отработано',
        short: 'Отработано',
        hint: 'Состоялось + не состоялось + перенесено.',
        kind: 'count',
    },
    {
        code: 'done',
        label: 'Состоялось (результативно)',
        short: 'Состоялось',
        hint: 'События с действием «Состоялся» — результативные коммуникации.',
        kind: 'count',
    },
    {
        code: 'notHeld',
        label: 'Не состоялось',
        short: 'Не сост.',
        hint: 'События с действием «Не состоялся» (нерезультативные: недозвон, занято…).',
        kind: 'count',
    },
    {
        code: 'postponed',
        label: 'Перенесено',
        short: 'Перенос',
        hint: 'Переносы: событие запланировано заново на другую дату.',
        kind: 'count',
    },
    {
        code: 'planned',
        label: 'Новых планов',
        short: 'Планы',
        hint: 'Новые планы, созданные в этот день.',
        kind: 'count',
    },
    {
        code: 'plannedBeyond',
        label: 'Запланировано на будущее',
        short: 'На будущее',
        hint: 'Планы и переносы этого дня с дедлайном позже конца дня.',
        kind: 'count',
    },
    {
        code: 'documents',
        label: 'Документы',
        short: 'Док.',
        hint: 'Отправленные КП, счета, договоры.',
        kind: 'count',
    },
    {
        code: 'sales',
        label: 'Продажи',
        short: 'Продажи',
        hint: 'Записи «Продажа» за день.',
        kind: 'count',
    },
    {
        code: 'refusals',
        label: 'Отказы',
        short: 'Отказы',
        hint: 'Записи «Отказ» за день.',
        kind: 'count',
    },
    {
        code: 'resultRate',
        label: 'Результативность',
        short: 'Результ. %',
        hint: 'Состоялось / отработано. В рейтинге — при ≥ 3 отработанных.',
        kind: 'percent',
        ratingMinBase: 3,
    },
    {
        code: 'planCompletion',
        label: 'Отработано из плана CRM',
        short: 'Отраб. плана %',
        hint: 'Отработано / запланировано в CRM на день: сколько из плана дня взяли в работу.',
        kind: 'percent',
        ratingMinBase: 1,
    },
    {
        code: 'planResultRate',
        label: 'Конверсия плана CRM',
        short: 'Конв. плана %',
        hint:
            'Состоялось / План CRM. В числителе все состоявшиеся за день, а не только из плана, ' +
            'поэтому бывает больше 100 %.',
        kind: 'percent',
        ratingMinBase: 1,
    },
    {
        code: 'callsCount',
        label: 'Звонки факт',
        short: 'Звонки',
        hint: 'Успешные звонки по телефонии (длительность больше 0).',
        kind: 'count',
    },
    {
        code: 'airtimeMinutes',
        label: 'Эфир',
        short: 'Эфир, мин',
        hint: 'Суммарная длительность звонков по телефонии.',
        kind: 'minutes',
    },
];

export const DIGEST_METRIC_BY_CODE: Record<DigestMetricCode, DigestMetricDef> =
    Object.fromEntries(DIGEST_METRICS.map(metric => [metric.code, metric])) as Record<
        DigestMetricCode,
        DigestMetricDef
    >;

/** Колонки задач Битрикса (блок сразу после «План CRM»). */
export const DIGEST_TASK_TABLE_METRICS = [
    'tasksMorning',
    'tasksEver',
    'tasksNow',
    'tasksClosed',
] as const satisfies readonly DigestMetricCode[];

export type DigestTaskMetricCode = (typeof DIGEST_TASK_TABLE_METRICS)[number];

const TASK_METRIC_CODES = new Set<string>(DIGEST_TASK_TABLE_METRICS);

/** Колонка задач Битрикса (показывается, только если задачи посчитаны). */
export const isDigestTaskMetric = (code: DigestMetricCode): code is DigestTaskMetricCode =>
    TASK_METRIC_CODES.has(code);

/** Колонки таблицы по сотрудникам (порядок показа). */
export const DIGEST_TABLE_METRICS: readonly DigestMetricCode[] = [
    'plannedAtStart',
    ...DIGEST_TASK_TABLE_METRICS,
    'done',
    'notHeld',
    'postponed',
    'planResultRate',
    'plannedBeyond',
    'documents',
    'sales',
    'refusals',
    'resultRate',
    'callsCount',
    'airtimeMinutes',
];

/**
 * Метрики графика победителей рейтинга: колонки таблицы без задач Битрикса
 * (рейтинги и сравнения задачи не трогают).
 */
export const DIGEST_RATING_CHART_METRICS: readonly DigestMetricCode[] =
    DIGEST_TABLE_METRICS.filter(code => !isDigestTaskMetric(code));

/** Ключевые метрики доски рейтингов. */
export const DIGEST_RATING_METRICS: readonly DigestMetricCode[] = [
    'done',
    'resultRate',
    'planResultRate',
    'sales',
    'plannedBeyond',
    'callsCount',
    'airtimeMinutes',
];

/** Метрики карточки сравнения «сотрудник — Ø отдел — Ø все». */
export const DIGEST_COMPARE_METRICS: readonly DigestMetricCode[] = [
    'plannedAtStart',
    'done',
    'notHeld',
    'postponed',
    'planResultRate',
    'plannedBeyond',
    'sales',
    'resultRate',
    'callsCount',
    'airtimeMinutes',
];

/** Коды типов, которые считаются звонком (зеркало реестра бэка). */
export const DIGEST_CALL_TYPE_CODES: readonly string[] = [
    'xo',
    'call',
    'call_in_progress',
    'call_in_money',
    'come_call',
    'site',
];

export const DIGEST_TYPE_GROUP_LABELS: Record<DigestTypeGroup, string> = {
    call: 'Звонки',
    presentation: 'Презентации',
    meeting: 'Встречи',
    document: 'Документы',
    outcome: 'Итоги',
    other: 'Прочее',
};

/** Фолбэк-подписи действий (приоритет — имена item'ов портала). */
export const DIGEST_ACTION_LABELS: Record<string, string> = {
    plan: 'Запланирован',
    pound: 'Перенос',
    done: 'Состоялся',
    act_noresult_fail: 'Не состоялся',
    act_send: 'Отправлен',
};

/** Стек почасового графика событий дня. */
export type DigestStackKey =
    | 'done'
    | 'notHeld'
    | 'postponed'
    | 'planned'
    | 'documents'
    | 'sales'
    | 'refusals';

export interface DigestStackDef {
    key: DigestStackKey;
    label: string;
    /** CSS-токен цвета (april-tokens.css), резолвится для canvas. */
    token: string;
}

export const DIGEST_EVENT_STACKS: readonly DigestStackDef[] = [
    { key: 'done', label: 'Состоялось', token: '--digest-done' },
    { key: 'notHeld', label: 'Не состоялось', token: '--digest-not-held' },
    { key: 'postponed', label: 'Перенесено', token: '--digest-postponed' },
    { key: 'planned', label: 'Новый план', token: '--digest-planned' },
    { key: 'documents', label: 'Документы', token: '--digest-documents' },
    { key: 'sales', label: 'Продажи', token: '--digest-sales' },
    { key: 'refusals', label: 'Отказы', token: '--digest-refusals' },
];

export const DIGEST_PLANNED_STACK: DigestStackDef = {
    key: 'planned',
    label: 'Запланировано на час',
    token: '--digest-planned-at-start',
};

export const DIGEST_CALLS_TOKENS = {
    calls: '--digest-calls',
    airtime: '--digest-airtime',
} as const;
