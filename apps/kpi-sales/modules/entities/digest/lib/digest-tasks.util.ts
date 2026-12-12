/**
 * Задачи Битрикса в дайджесте: числа колонок из счётчиков бэка и признак,
 * что колонки задач вообще показывать. Чистые функции.
 */
import type {
    DigestReport,
    DigestTaskMetric,
    DigestTasksCounters,
} from '../model';
import type { DigestTaskMetricCode } from './digest-catalog';

/** Колонка таблицы → колонка задач бэка (поле metric ручки списка). */
export const DIGEST_TASK_METRIC_OF_CODE: Record<DigestTaskMetricCode, DigestTaskMetric> = {
    tasksMorning: 'morning',
    tasksEver: 'ever',
    tasksNow: 'now',
    tasksClosed: 'closed',
};

export type DigestTaskMetricValues = Record<DigestTaskMetricCode, number | null>;

/**
 * Числа колонок задач. Задачи не считались (null/нет поля) — все «—»;
 * «С утра» до начала сегодняшнего рабочего дня — «—».
 */
export const taskMetricValues = (
    tasks: DigestTasksCounters | null | undefined,
): DigestTaskMetricValues => ({
    tasksMorning: tasks?.morning ? tasks.morning.total : null,
    tasksEver: tasks ? tasks.ever.total : null,
    tasksNow: tasks ? tasks.now.total : null,
    tasksClosed: tasks ? tasks.closed.total : null,
});

/**
 * Колонки задач показываются, только если задачи включены на портале и
 * поле tasks пришло в ответе (у старого бэка его нет). null у сотрудника —
 * колонка есть, в ячейке «—».
 */
export const isDigestTasksShown = (report: DigestReport): boolean =>
    report.tasksMeta?.enabled === true &&
    report.employees.some(employee => employee.tasks !== undefined);
