import type { ReportDataNeeds } from '@/modules/feature/report-flow';

/** Источник данных отчёта, способный блокировать страницу. */
export type ReportGateSource = NonNullable<ReportDataNeeds['blocking']>;

/**
 * Состояние источника: идёт ли загрузка, приходил ли ответ, есть ли данные,
 * упал ли запрос по текущему ключу.
 */
export interface ReportGateSourceState {
    isLoading: boolean;
    isFetched: boolean;
    hasData: boolean;
    isFailed: boolean;
}

export interface ReportGate {
    /** Блокирующий источник ещё считается (или ответа не было) — нужна заставка. */
    isPending: boolean;
    /** Данные для показа есть (у вкладки без блокирующего источника — всегда). */
    hasData: boolean;
    /**
     * Запрос нового периода запланирован, но ещё не ушёл (стрелки быстрых
     * периодов): страница ждёт, данные в сторе — от прежнего периода.
     */
    isAwaitingRequest: boolean;
    /**
     * Запрос блокирующего источника по текущему ключу упал: заставки нет,
     * сам он не повторяется — нужен «Повторить» (или другое явное действие).
     */
    isFailed: boolean;
}

/**
 * Что показывает каркас страницы: страницу блокирует только главный
 * источник вкладки (карта нужд, getReportDataNeeds). Вкладка без такого
 * источника не показывает ни заставку, ни «нет данных» — её содержимое
 * рисуется сразу.
 *
 * isPeriodRequestScheduled — отметка «запрос периода запланирован»
 * (report.isPeriodRequestScheduled): подпись периода уже новая, данные ещё
 * старые — это ожидание, строки прежнего периода не показываются.
 */
export const resolveReportGate = (
    blocking: ReportDataNeeds['blocking'],
    sources: Record<ReportGateSource, ReportGateSourceState>,
    isPeriodRequestScheduled = false,
): ReportGate => {
    if (blocking === null) {
        return {
            isPending: false,
            hasData: true,
            isAwaitingRequest: false,
            isFailed: false,
        };
    }
    if (isPeriodRequestScheduled) {
        return {
            isPending: true,
            hasData: false,
            isAwaitingRequest: true,
            isFailed: false,
        };
    }
    const source = sources[blocking];
    const isFailed = source.isFailed && !source.isLoading;
    return {
        isPending: !isFailed && (source.isLoading || !source.isFetched),
        hasData: source.hasData,
        isAwaitingRequest: false,
        isFailed,
    };
};

/** Что рисует каркас страницы отчёта. */
export type ReportFrameView =
    /** Полноэкранная заставка Processing (до капа). */
    | 'processing'
    /** Тело отчёта. */
    | 'content'
    /**
     * Запрос нового периода ещё не ушёл: лоадер под шапкой, без заставки —
     * стрелки периода остаются доступны для следующих нажатий.
     */
    | 'awaiting-request'
    /** Кап заставки истёк, а расчёт идёт: «Отчёт ещё считается». */
    | 'calculating'
    /**
     * Запрос блокирующего источника упал, показать нечего: ошибка и
     * «Повторить» (сам запрос не повторяется — иначе ходил бы по кругу).
     */
    | 'error'
    /** Ответ пришёл пустым: «Нет данных». */
    | 'empty';

/**
 * Вид каркаса по гейту и капу заставки (processingCapped — заставка
 * показывалась дольше PROCESSING_CAP_MS). Строки рисуются только при
 * наличии данных: данные прежнего ключа очищаются при запросе нового
 * (getReportData / getCallingStatistics), поэтому после капа идущий расчёт
 * нового периода показывает «Отчёт ещё считается», а не старые строки.
 */
export const resolveReportFrameView = (
    gate: ReportGate,
    processingCapped: boolean,
): ReportFrameView => {
    if (gate.isAwaitingRequest) return 'awaiting-request';
    // Упал пересчёт уже загруженного ключа — прежний расчёт того же
    // периода остаётся на экране (ошибку показывает плашка над ним).
    if (gate.isFailed && !gate.hasData) return 'error';
    if (gate.isPending && !processingCapped) return 'processing';
    if (gate.hasData) return 'content';
    return gate.isPending ? 'calculating' : 'empty';
};
