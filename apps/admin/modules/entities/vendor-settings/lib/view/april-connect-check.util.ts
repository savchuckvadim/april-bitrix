import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import {
    APRIL_CONNECT_CHECK_TEXT as TEXT,
    APRIL_CONNECT_READY_CHECK_LABELS,
    type AprilConnectHealthProbe,
    type AprilConnectHealthReport,
    type AprilConnectReadyCheck,
    type AprilConnectReadyProbe,
} from '../../model';

/**
 * Отчёт проверки сервера ссылок на оплату в виде, готовом к показу: итог,
 * сервер, время по Москве, строки health/ready и проверки ready. Компоненты
 * только рисуют эти поля.
 */

export type AprilConnectTone = 'success' | 'warning' | 'destructive';

export interface AprilConnectVerdictView {
    tone: AprilConnectTone;
    label: string;
}

export interface AprilConnectProbeView {
    title: string;
    path: string;
    tone: AprilConnectTone;
    status: string;
    /** Версия, время сервера, HTTP-код, длительность через « · »; пусто — нечего сказать. */
    facts: string;
    error: string | null;
}

export interface AprilConnectReadyCheckView {
    /** Имя проверки, как прислал сервер: ключ строки. */
    name: string;
    /** «Настройки магазина (config)» для известных, иначе имя как есть. */
    title: string;
    tone: AprilConnectTone;
    status: string;
    detail: string | null;
}

export interface AprilConnectReportView {
    verdict: AprilConnectVerdictView;
    server: string;
    /** «проверено 22.12.2026, 09:00:01 МСК, заняло 1,2 с». */
    checkedAt: string;
    /** Почему сервер не опрашивался; null — опрос был. */
    reason: string | null;
    reasonTone: AprilConnectTone;
    /** Строки опроса; null — сервер не опрашивался. */
    health: AprilConnectProbeView | null;
    ready: AprilConnectProbeView | null;
    checks: AprilConnectReadyCheckView[];
}

/** Время по Москве для людей; не дата — строка как есть. */
export function moscowTime(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return `${date.toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })} МСК`;
}

/** «850 мс», «1,2 с», «20 с». */
export function formatDurationMs(ms: number): string {
    if (ms < 1000) return `${Math.max(0, Math.round(ms))} мс`;
    return `${(ms / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} с`;
}

/** Итог проверки: в порядке, ключ не задан или есть сбой. */
export function aprilConnectVerdict(
    report: Pick<AprilConnectHealthReport, 'ok' | 'configured'>,
): AprilConnectVerdictView {
    if (report.ok) return { tone: 'success', label: TEXT.verdictOk };
    if (!report.configured) return { tone: 'warning', label: TEXT.verdictNoKey };
    return { tone: 'destructive', label: TEXT.verdictFail };
}

/** Подпись проверки ready: по-русски для известных, имя сервера рядом. */
export function readyCheckTitle(name: string): string {
    const label = APRIL_CONNECT_READY_CHECK_LABELS[name];
    return label ? `${label} (${name})` : name;
}

function httpFact(status: number | null): string {
    return status === null ? TEXT.noAnswer : TEXT.httpStatus(status);
}

function joinFacts(facts: ReadonlyArray<string | null>): string {
    return facts.filter((fact): fact is string => Boolean(fact)).join(' · ');
}

function probeStatus(ok: boolean): Pick<AprilConnectProbeView, 'tone' | 'status'> {
    return ok
        ? { tone: 'success', status: TEXT.probeOk }
        : { tone: 'destructive', status: TEXT.probeFail };
}

export function healthProbeView(probe: AprilConnectHealthProbe): AprilConnectProbeView {
    return {
        title: TEXT.healthTitle,
        path: TEXT.healthPath,
        ...probeStatus(probe.ok),
        facts: joinFacts([
            probe.version ? TEXT.version(probe.version) : null,
            probe.serverTime ? TEXT.serverTime(moscowTime(probe.serverTime)) : null,
            httpFact(probe.httpStatus),
            formatDurationMs(probe.durationMs),
        ]),
        error: probe.ok ? null : probe.error,
    };
}

export function readyProbeView(probe: AprilConnectReadyProbe): AprilConnectProbeView {
    return {
        title: TEXT.readyTitle,
        path: TEXT.readyPath,
        ...probeStatus(probe.ok),
        facts: joinFacts([httpFact(probe.httpStatus), formatDurationMs(probe.durationMs)]),
        error: probe.ok ? null : probe.error,
    };
}

export function readyCheckView(check: AprilConnectReadyCheck): AprilConnectReadyCheckView {
    return {
        name: check.name,
        title: readyCheckTitle(check.name),
        tone: check.ok ? 'success' : 'destructive',
        status: check.ok ? TEXT.checkOk : TEXT.checkFail,
        detail: check.detail,
    };
}

/** Весь отчёт для показа. Сервер не опрашивался — строк health/ready нет, есть причина. */
export function aprilConnectReportView(report: AprilConnectHealthReport): AprilConnectReportView {
    const reason = report.error ?? (report.configured ? null : TEXT.noKeyReason);
    const polled = reason === null;
    return {
        verdict: aprilConnectVerdict(report),
        server: report.server ?? TEXT.serverUnknown,
        checkedAt: TEXT.checkedAt(moscowTime(report.checkedAt), formatDurationMs(report.durationMs)),
        reason,
        reasonTone: report.configured ? 'destructive' : 'warning',
        health: polled ? healthProbeView(report.health) : null,
        ready: polled ? readyProbeView(report.ready) : null,
        checks: polled ? report.ready.checks.map(readyCheckView) : [],
    };
}

/** Сбой самого запроса проверки (до бэка не дошли или он не ответил вовремя). */
export function checkRequestErrorMessage(error: unknown): string {
    const code =
        error && typeof error === 'object' ? (error as { code?: unknown }).code : undefined;
    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') return TEXT.timeout;
    if (code === 'ERR_NETWORK') return TEXT.network;
    return getApiErrorMessage(error);
}
