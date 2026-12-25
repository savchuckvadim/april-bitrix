import type { ReportSourceStatus } from '@/modules/feature/report-flow';
import type { ReportFlowKind } from '@/modules/feature/report-flow/model/report-queue.util';
import { PROCESSING_DURATION_SEC } from '@/modules/shared/processing/lib/processing-fx';
import {
    REPORT_LONG_WAIT_MS,
    REPORT_MAIN_LOADER_DELAY_MS,
} from './report-blocks.consts';

/** Ожидание одного запроса источника: какой ключ и с какого момента ждём. */
export interface ReportWait {
    requestKey: string;
    since: number;
}

export interface ReportMainLoaderSource {
    /** Источник хоть раз приносил ответ (смену периода отметка переживает). */
    isFetched: boolean;
    /** null — источник не ждёт (пришёл или упал). */
    wait: ReportWait | null;
}

export interface ReportMainLoaderState {
    /** Вместо тела отчёта — главный лоадер. */
    isShown: boolean;
    /** Ожидание затянулось — подсказка «можно сузить период». */
    isLongWait: boolean;
    /** Ожидающий запрос: новый — новые счётчик и отсчёт. */
    waitId: string;
    /** Сколько секунд осталось счётчику до подсказки долгого расчёта. */
    countdownSec: number;
    /** Когда вид изменится сам по себе (timestamp); null — никогда. */
    changesAt: number | null;
}

const HIDDEN: ReportMainLoaderState = {
    isShown: false,
    isLongWait: false,
    waitId: '',
    countdownSec: 0,
    changesAt: null,
};

/**
 * Отсчёт ожидания запроса: тот же ключ продолжает прежний, новый ключ
 * (период, состав) начинает заново, конец ожидания отсчёт снимает.
 */
export const trackReportWait = (
    previous: ReportWait | null,
    status: ReportSourceStatus,
    requestKey: string,
    now: number,
): ReportWait | null => {
    if (status !== 'pending') return null;
    return previous?.requestKey === requestKey
        ? previous
        : { requestKey, since: now };
};

/**
 * Показывать ли главный лоадер вместо тела отчёта. Лоадер заменяет каркас:
 * главный источник вкладки (blocking из карты нужд) ждёт — статус pending,
 * даже если прежние строки в сторе остались («Пересчитать»). Задержка
 * REPORT_MAIN_LOADER_DELAY_MS — только после первого ответа источника: до
 * него лоадер сразу, чтобы стартовая заставка не мигала каркасом. Вкладки
 * без главного источника лоадера не знают.
 */
export const resolveReportMainLoader = (
    blocking: ReportFlowKind | null,
    sources: Record<ReportFlowKind, ReportMainLoaderSource>,
    now: number,
): ReportMainLoaderState => {
    if (blocking === null) return HIDDEN;
    const { isFetched, wait } = sources[blocking];
    if (!wait) return HIDDEN;

    const delay = isFetched ? REPORT_MAIN_LOADER_DELAY_MS : 0;
    const showAt = wait.since + delay;
    const longWaitAt = wait.since + REPORT_LONG_WAIT_MS;
    const isShown = now >= showAt;
    const isLongWait = now >= longWaitAt;
    const nextChange = isShown ? longWaitAt : showAt;

    return {
        isShown,
        isLongWait,
        waitId: `${blocking}:${wait.requestKey}:${wait.since}`,
        // Не больше полной длительности: после стартовой заставки счётчик
        // не должен прыгать вверх.
        countdownSec: Math.min(
            PROCESSING_DURATION_SEC,
            Math.max(0, Math.ceil((longWaitAt - now) / 1000)),
        ),
        changesAt: isLongWait ? null : nextChange,
    };
};
