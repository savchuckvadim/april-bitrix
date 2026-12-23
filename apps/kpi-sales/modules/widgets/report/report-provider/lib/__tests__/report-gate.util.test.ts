import { describe, expect, it } from 'vitest';
import {
    resolveReportFrameView,
    resolveReportGate,
    type ReportFrameTiming,
    type ReportGate,
    type ReportGateSource,
    type ReportGateSourceState,
} from '../report-gate.util';

/*
 * Каркас страницы: полноэкранная заставка — только при старте, до первого
 * ответа сервера главному источнику вкладки (около секунды). Дальше шапка,
 * фильтры и вкладки видны всегда, а «считаем…», «не загрузилось» и «нет
 * данных» показывают сами блоки. Вкладка без главного источника заставки
 * не показывает вовсе.
 */

const ANSWERED: ReportGateSourceState = { isAnswered: true };
const NOT_ANSWERED: ReportGateSourceState = { isAnswered: false };

const sources = (
    report: ReportGateSourceState,
    calling: ReportGateSourceState,
): Record<ReportGateSource, ReportGateSourceState> => ({ report, calling });

/** Старт: заставка ещё ни разу не снималась, кап не истёк. */
const AT_START: ReportFrameTiming = { processingCapped: false, started: false };

describe('resolveReportGate — старт', () => {
    it('события ещё без ответа сервера — старт (заставка)', () => {
        expect(
            resolveReportGate('report', sources(NOT_ANSWERED, ANSWERED)),
        ).toEqual({ isStarting: true, isAwaitingRequest: false });
    });

    it('сервер ответил событиям (хоть «в очереди») — не старт, звонки не держат', () => {
        expect(
            resolveReportGate('report', sources(ANSWERED, NOT_ANSWERED)),
        ).toEqual({ isStarting: false, isAwaitingRequest: false });
    });

    it('вкладка «Звонки»: держит только ответ статистики звонков', () => {
        expect(
            resolveReportGate('calling', sources(ANSWERED, NOT_ANSWERED))
                .isStarting,
        ).toBe(true);
        expect(
            resolveReportGate('calling', sources(NOT_ANSWERED, ANSWERED))
                .isStarting,
        ).toBe(false);
    });

    it('вкладка без главного источника — ни заставки, ни ожидания', () => {
        expect(
            resolveReportGate(null, sources(NOT_ANSWERED, NOT_ANSWERED), true),
        ).toEqual({ isStarting: false, isAwaitingRequest: false });
    });

    it('запрос периода после стрелок запланирован — ожидание запроса', () => {
        expect(
            resolveReportGate('report', sources(ANSWERED, ANSWERED), true)
                .isAwaitingRequest,
        ).toBe(true);
    });
});

describe('resolveReportFrameView — что рисует каркас', () => {
    const starting: ReportGate = { isStarting: true, isAwaitingRequest: false };
    const answered: ReportGate = { isStarting: false, isAwaitingRequest: false };

    it('старт, первого ответа ещё нет — заставка', () => {
        expect(resolveReportFrameView(starting, AT_START)).toBe('processing');
    });

    it('заставка снимается по первому ответу сервера — страница (блоки сами пишут «считаем…»)', () => {
        expect(resolveReportFrameView(answered, AT_START)).toBe('content');
    });

    it('страница уже показывалась — заставка не возвращается (смена вкладки, периода, «Пересчитать»)', () => {
        expect(
            resolveReportFrameView(starting, {
                processingCapped: false,
                started: true,
            }),
        ).toBe('content');
    });

    it('сервер так и не ответил за кап — страница: фильтры доступны, долгий расчёт — подсказкой в блоке', () => {
        expect(
            resolveReportFrameView(starting, {
                processingCapped: true,
                started: false,
            }),
        ).toBe('content');
    });

    it('запрос периода запланирован — лоадер под шапкой, без заставки', () => {
        expect(
            resolveReportFrameView(
                { isStarting: false, isAwaitingRequest: true },
                { processingCapped: false, started: true },
            ),
        ).toBe('awaiting-request');
    });
});
