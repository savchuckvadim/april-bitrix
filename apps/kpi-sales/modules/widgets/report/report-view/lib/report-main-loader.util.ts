import type { ReportSourceStatus } from '@/modules/feature/report-flow';
import type { ReportFlowKind } from '@/modules/feature/report-flow/model/report-queue.util';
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
    /** Цифры источника уже на экране (в том числе предварительные). */
    hasData: boolean;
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
 * Показывать ли главный лоадер вместо тела отчёта: главный источник вкладки
 * (blocking из карты нужд) ждёт дольше REPORT_MAIN_LOADER_DELAY_MS, а его
 * цифр на экране нет. Вкладки без главного источника лоадера не знают.
 */
export const resolveReportMainLoader = (
    blocking: ReportFlowKind | null,
    sources: Record<ReportFlowKind, ReportMainLoaderSource>,
    now: number,
): ReportMainLoaderState => {
    if (blocking === null) return HIDDEN;
    const { hasData, wait } = sources[blocking];
    if (hasData || !wait) return HIDDEN;

    const showAt = wait.since + REPORT_MAIN_LOADER_DELAY_MS;
    const longWaitAt = wait.since + REPORT_LONG_WAIT_MS;
    const isShown = now >= showAt;
    const isLongWait = now >= longWaitAt;
    const nextChange = isShown ? longWaitAt : showAt;

    return {
        isShown,
        isLongWait,
        waitId: `${blocking}:${wait.requestKey}:${wait.since}`,
        countdownSec: Math.max(0, Math.ceil((longWaitAt - now) / 1000)),
        changesAt: isLongWait ? null : nextChange,
    };
};
