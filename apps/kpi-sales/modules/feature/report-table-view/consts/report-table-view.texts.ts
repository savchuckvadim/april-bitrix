import type { ReportColumnGroup } from './report-columns.consts';
import type {
    ReportColumnIconCode,
    ReportTableHeaderMode,
} from './report-table-view.consts';

/** Тексты вида таблиц отчёта: по-русски, без кодов. */

/** Подписи групп колонок над их колонками. */
export const REPORT_COLUMN_GROUP_LABELS: Readonly<
    Record<ReportColumnGroup, string>
> = {
    communications: 'Коммуникации',
    due: 'К исполнению',
    call: 'Звонок',
    site: 'Заявка с сайта',
    presentation: 'Презентация',
    presentation_uniq: 'Уникальная презентация',
    presentation_contact_uniq: 'Уникальная по контакту',
    documents: 'Документы',
    outcomes: 'Итоги сделки',
    calls: 'Звонки по длительности',
    airtime: 'Эфирное время',
    taken_to_work: 'Взято в работу',
    decision: 'На решение',
    tasks: 'Задачи',
};

/** Названия иконок в выборе. */
export const REPORT_COLUMN_ICON_LABELS: Readonly<
    Record<ReportColumnIconCode, string>
> = {
    scheduled: 'Назначено',
    target: 'План',
    call: 'Звонок',
    presentation: 'Презентация',
    document: 'Документ',
    sale: 'Продажа',
    supply: 'Поставка',
    due: 'К исполнению',
    expired: 'Просрочено',
    pound: 'Перенос',
    notHeld: 'Не состоялось',
    fail: 'Отказ',
    site: 'Заявка с сайта',
    communications: 'Коммуникации',
    tasks: 'Задачи',
    duration: 'Длительность',
    tag: 'Признак',
    budget: 'Бюджет',
    commerce: 'Коммерция',
    other: 'Прочие',
    unset: 'Тип не задан',
};

/** Варианты вида шапки. */
export const REPORT_TABLE_HEADER_MODE_LABELS: Readonly<
    Record<ReportTableHeaderMode, string>
> = {
    full: 'Полные названия',
    short: 'Короткие названия',
    icons: 'Иконки',
};
