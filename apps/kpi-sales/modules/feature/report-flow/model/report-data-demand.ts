import type { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import {
    getReportDataNeeds,
    type ReportDataNeeds,
} from '../lib/report-data-needs.util';
import type { ReportFlowKind } from './report-queue.util';

/**
 * Заявки на данные «вне вкладки». Карта нужд отвечает за вкладки отчёта, но
 * данные бывают нужны и тому, что вкладкой не является: страница сотрудника
 * берёт заглавный показатель из командного отчёта по событиям, с какой бы
 * вкладки на неё ни пришли. Такой потребитель заявляет источник на время
 * своей жизни; загрузка «по необходимости» и «Применить» учитывают заявки
 * наравне с нуждами вкладки.
 *
 * Счётчик, а не флаг: заявителей одного источника может быть несколько.
 * Заявки появляются и снимаются в эффектах, уже после рендера, — поэтому
 * их можно слушать (subscribeReportDataDemands): плашка ошибки над отчётом
 * перерисовывается, когда заявки меняются, а не только при смене вкладки.
 */
export type ReportDataDemands = Readonly<Record<ReportFlowKind, number>>;

const NO_DEMANDS: ReportDataDemands = { report: 0, calling: 0 };

/** Неизменяемый снимок: новый объект на каждое изменение. */
let demands: ReportDataDemands = NO_DEMANDS;
const listeners = new Set<() => void>();

const setDemands = (next: ReportDataDemands): void => {
    demands = next;
    listeners.forEach(listener => listener());
};

const changeDemand = (kind: ReportFlowKind, delta: number): void =>
    setDemands({ ...demands, [kind]: Math.max(0, demands[kind] + delta) });

/** Заявить источник; возвращает снятие заявки (повторный вызов безвреден). */
export const addReportDataDemand = (kind: ReportFlowKind): (() => void) => {
    changeDemand(kind, 1);
    let released = false;
    return () => {
        if (released) return;
        released = true;
        changeDemand(kind, -1);
    };
};

/** Снять все заявки — для тестов. */
export const resetReportDataDemands = (): void => setDemands(NO_DEMANDS);

/** Текущие заявки (снимок для useSyncExternalStore). */
export const getReportDataDemands = (): ReportDataDemands => demands;

/** Подписка на изменение заявок; возвращает отписку. */
export const subscribeReportDataDemands = (
    listener: () => void,
): (() => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

/** Нужды вкладки плюс переданные заявки (чистая функция). */
export const reportDataNeedsWith = (
    type: EReportType,
    current: ReportDataDemands,
): ReportDataNeeds => {
    const needs = getReportDataNeeds(type);
    return {
        events: needs.events || current.report > 0,
        callings: needs.callings || current.calling > 0,
        blocking: needs.blocking,
    };
};

/**
 * Что нужно загрузить прямо сейчас: нужды вкладки плюс заявки потребителей
 * вне вкладки. Блокирующий источник заявки не меняют — страницу по-прежнему
 * держит только главный источник вкладки.
 */
export const activeReportDataNeeds = (type: EReportType): ReportDataNeeds =>
    reportDataNeedsWith(type, demands);
