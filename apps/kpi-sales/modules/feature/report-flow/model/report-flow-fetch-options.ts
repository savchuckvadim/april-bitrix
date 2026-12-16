import {
    failureNeedsForceRefresh,
    REPORT_LOAD_FAILURE_KIND,
    type ReportLoadFailure,
} from '@/modules/shared/lib/report-load-failure/report-load-failure';

/** Параметры запроса событий или звонков отчёта. */
export interface ReportFlowFetchOptions {
    /** Повторный POST поллинга/WS: без прелоадера и дедуп-гейта. */
    poll?: boolean;
    /** Пересчитать, игнорируя кэш бэка. */
    forceRefresh?: boolean;
    /**
     * Автоматический повтор после сбоя транспорта (5xx, таймаут, сеть): без
     * прелоадера и дедуп-гейта, с теми же poll / forceRefresh, что у
     * упавшего запроса. Его собственный сбой — уже ошибка ключа.
     */
    transportRetry?: boolean;
    /**
     * Ключ, по которому шёл поллинг или упавший запрос: повтор — только по
     * нему (см. isStaleRepeat).
     */
    expectedKey?: string;
}

/** Повтор запроса или поллинга — не дублирует уже идущий запрос. */
export const isRepeatRequest = (options: ReportFlowFetchOptions): boolean =>
    Boolean(options.poll || options.transportRetry);

/**
 * Повтор по таймеру (поллинг, автоповтор после сбоя) устарел: фильтр уже
 * другой (ключ пересчитан из текущего периода и не совпал с ожидаемым) или
 * запрос нового периода после стрелок запланирован. Такой повтор не уходит:
 * по новому ключу он отправил бы чужой forceRefresh (и бэк выбросил бы
 * кэш закрытого месяца), а новый период запросят стрелки или «Применить».
 */
export const isStaleRepeat = (
    options: ReportFlowFetchOptions,
    requestKey: string,
    isPeriodRequestScheduled: boolean,
): boolean =>
    isRepeatRequest(options) &&
    (isPeriodRequestScheduled || options.expectedKey !== requestKey);

/**
 * forceRefresh запроса. Поллинг — без флага (он лишь читает конверт из
 * кэша). Явный повтор ключа, расчёт которого упал на сервере («Применить»,
 * «Повторить»), — с флагом: бэк держит конверт ошибки в кэше (~2 мин), и
 * без флага вернул бы ту же ошибку, не пересчитывая. Повтор упавшего
 * пересчёта — тоже с флагом. После сбоя транспорта обычной загрузки флаг
 * не ставится: расчёт мог быть цел, а forceRefresh выбросил бы готовый кэш
 * закрытых месяцев и поставил тяжёлый пересчёт.
 */
export const resolveForceRefresh = (
    options: ReportFlowFetchOptions,
    currentKeyFailure: ReportLoadFailure | null,
): true | undefined => {
    if (options.poll) return undefined;
    if (options.forceRefresh) return true;
    return failureNeedsForceRefresh(currentKeyFailure) ? true : undefined;
};

/**
 * Устаревший повтор, который нельзя бросать: автоповтор упавшего пересчёта
 * (forceRefresh) по тому же ключу, сработавший в окне стрелок (ушли стрелкой
 * и вернулись на тот же период). Брошенный, он потерял бы пересчёт: запрос
 * стрелок по этому ключу ушёл бы без флага. Его откладывают до конца окна.
 */
export const shouldDeferStaleRepeat = (
    options: ReportFlowFetchOptions,
    requestKey: string,
): boolean =>
    options.forceRefresh === true && options.expectedKey === requestKey;

/**
 * Что делать при сбое транспорта: первый сбой — один автоматический повтор
 * (загрузка продолжается, поллинг не обрывается), сбой самого повтора —
 * ошибка ключа. Повтор несёт forceRefresh упавшего запроса и его ключ:
 * флаг переносится только на тот же ключ (isStaleRepeat).
 */
export const transportFailureStep = (
    options: ReportFlowFetchOptions,
): 'retry' | 'fail' => (options.transportRetry ? 'fail' : 'retry');

/** Обстоятельства упавшего запроса для отметки ошибки ключа. */
export interface FailedRequest {
    /** В сторе остались данные этого же ключа (см. ReportLoadFailure). */
    keepsData: boolean;
    /** Запрос шёл с forceRefresh (пересчёт). */
    forceRefresh: boolean;
}

/** Сбой транспорта повтора — ошибка ключа вида transport. */
export const transportFailure = (request: FailedRequest): ReportLoadFailure => ({
    kind: REPORT_LOAD_FAILURE_KIND.transport,
    ...request,
});

/** Ошибка расчёта на сервере (конверт error, WS-событие ошибки). */
export const calculationFailure = (
    request: FailedRequest,
): ReportLoadFailure => ({
    kind: REPORT_LOAD_FAILURE_KIND.calculation,
    ...request,
});
