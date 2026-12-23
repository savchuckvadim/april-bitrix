import type { ReportDataNeeds } from '@/modules/feature/report-flow';

/** Источник данных отчёта, способный держать стартовую заставку. */
export type ReportGateSource = NonNullable<ReportDataNeeds['blocking']>;

/** Что каркасу нужно знать об источнике. */
export interface ReportGateSourceState {
    /**
     * Сервер уже отвечал на запрос источника с открытия страницы: «в
     * очереди», цифрами (в том числе предварительными) или ошибкой.
     */
    isAnswered: boolean;
}

export interface ReportGate {
    /**
     * Старт: главный источник вкладки ещё не получил ни одного ответа
     * сервера — нужна заставка (около секунды: до ответа на первый запрос).
     */
    isStarting: boolean;
    /**
     * Запрос нового периода запланирован, но ещё не ушёл (стрелки быстрых
     * периодов): данные в сторе — от прежнего периода.
     */
    isAwaitingRequest: boolean;
}

/**
 * Что знает каркас страницы. Заставку держит только главный источник
 * вкладки (карта нужд, getReportDataNeeds) и только до первого ответа
 * сервера: дальше шапка, фильтры и вкладки видны всегда, а каждый блок сам
 * показывает «считаем…», «не загрузилось» или «нет данных». Вкладка без
 * такого источника заставки не показывает вовсе.
 *
 * isPeriodRequestScheduled — отметка «запрос периода запланирован»
 * (report.isPeriodRequestScheduled): подпись периода уже новая, данные ещё
 * старые — строки прежнего периода не показываются.
 */
export const resolveReportGate = (
    blocking: ReportDataNeeds['blocking'],
    sources: Record<ReportGateSource, ReportGateSourceState>,
    isPeriodRequestScheduled = false,
): ReportGate => {
    if (blocking === null) {
        return { isStarting: false, isAwaitingRequest: false };
    }
    return {
        isStarting: !sources[blocking].isAnswered,
        isAwaitingRequest: isPeriodRequestScheduled,
    };
};

/** Что рисует каркас страницы отчёта. */
export type ReportFrameView =
    /** Стартовая заставка Processing: первых ответов сервера ещё нет. */
    | 'processing'
    /** Страница: шапка, фильтры, вкладки и блоки со своими состояниями. */
    | 'content'
    /**
     * Запрос нового периода ещё не ушёл: лоадер под шапкой, без заставки —
     * стрелки периода остаются доступны для следующих нажатий.
     */
    | 'awaiting-request';

/** Время заставки: когда она уже не нужна, даже если ответа ещё нет. */
export interface ReportFrameTiming {
    /** Заставка показывалась дольше капа: дальше блоки сами пишут «считаем…». */
    processingCapped: boolean;
    /**
     * Страница уже показывалась с открытия каркаса: заставка больше не
     * возвращается — ни при смене вкладки, периода или состава, ни при
     * «Пересчитать».
     */
    started: boolean;
}

/**
 * Вид каркаса по гейту и времени заставки. Полноэкранная заставка — только
 * при старте; строки прежнего периода не рисуются ни при каком виде:
 * данные прежнего ключа очищаются при запросе нового (getReportData /
 * getCallingStatistics), а блоки без данных показывают своё состояние.
 */
export const resolveReportFrameView = (
    gate: ReportGate,
    { processingCapped, started }: ReportFrameTiming,
): ReportFrameView => {
    if (gate.isAwaitingRequest) return 'awaiting-request';
    if (gate.isStarting && !started && !processingCapped) return 'processing';
    return 'content';
};
