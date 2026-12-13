/**
 * «Что за числом»: клик по числу сотрудника в таблице открывает список того,
 * что за ним стоит. Записи KPI — из ответа дайджеста (новых запросов нет),
 * задачи Битрикса — с ручки списка задач. Проценты, звонки и эфир — не
 * кликабельны (за ними нет строк).
 */
import {
    isDigestRecordMetric,
    isDigestTaskMetric,
    type DigestMetricCode,
    type DigestRecordMetricCode,
    type DigestTaskMetricCode,
} from '@/modules/entities/digest';

export type DigestDrillCode = DigestRecordMetricCode | DigestTaskMetricCode;

/** Что открыто: сотрудник и колонка. */
export interface DigestDrillTarget {
    userId: number;
    code: DigestDrillCode;
}

/** Колонка кликабельна (за ней есть строки); иначе null. */
export const drillCodeOf = (code: DigestMetricCode): DigestDrillCode | null =>
    isDigestRecordMetric(code) || isDigestTaskMetric(code) ? code : null;

/** Число в ячейке открывает список: колонка со строками и число больше нуля. */
export const isDrillableValue = (code: DigestMetricCode, value: number | null): boolean =>
    drillCodeOf(code) !== null && value !== null && value > 0;

/** Последняя строка подсказки у кликабельного числа. */
export const DIGEST_DRILL_HINT_LINE = 'Нажмите на число — откроется список.';
