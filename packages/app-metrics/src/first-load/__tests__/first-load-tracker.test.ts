import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FirstLoadReport } from '../first-load.contract';
import {
    createFirstLoadTracker,
    FIRST_LOAD_WATCHDOG_MS,
} from '../first-load-tracker';

const DETAILS = { delivery: 'ws', source: 'server' } as const;

let now = 0;
let listeners: Map<string, () => void>;

const setup = (send = vi.fn<(report: FirstLoadReport) => unknown>()) => {
    const tracker = createFirstLoadTracker({
        front: 'kpi-sales',
        send,
        clock: () => now,
    });
    return { tracker, send };
};

describe('трекер первой загрузки', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        now = 0;
        listeners = new Map();
        vi.stubGlobal('performance', undefined);
        vi.stubGlobal('addEventListener', (name: string, fn: () => void) =>
            listeners.set(name, fn),
        );
        vi.stubGlobal('removeEventListener', (name: string) =>
            listeners.delete(name),
        );
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('один замер на документ: стадии по порядку, повтор не двигает первую', () => {
        const { tracker, send } = setup();
        tracker.start();
        tracker.setPage('events');
        now = 1000;
        tracker.mark('app-data');
        now = 2000;
        tracker.mark('filter');
        tracker.mark('app-data');
        now = 3456;
        tracker.shown(DETAILS);
        tracker.shown(DETAILS);
        tracker.failed();
        tracker.start();
        listeners.get('pagehide')?.();

        expect(send).toHaveBeenCalledTimes(1);
        expect(send.mock.calls[0]?.[0]).toStrictEqual({
            front: 'kpi-sales',
            page: 'events',
            result: 'shown',
            delivery: 'ws',
            source: 'server',
            tab: 'visible',
            seconds: 3.46,
            stages: [
                { stage: 'scripts-loaded', seconds: 0 },
                { stage: 'app-data', seconds: 1 },
                { stage: 'filter', seconds: 2 },
                { stage: 'numbers-shown', seconds: 3.46 },
            ],
        });
        expect(listeners.size).toBe(0);
    });

    it('вкладку закрыли до цифр — abandoned', () => {
        const { tracker, send } = setup();
        tracker.start();
        now = 5000;
        listeners.get('pagehide')?.();

        expect(send).toHaveBeenCalledWith(
            expect.objectContaining({
                result: 'abandoned',
                page: 'other',
                delivery: 'none',
                source: 'none',
                seconds: 5,
            }),
        );
    });

    it('сторож: через 180 с без цифр — abandoned', () => {
        const { tracker, send } = setup();
        tracker.start();
        vi.advanceTimersByTime(FIRST_LOAD_WATCHDOG_MS - 1);
        expect(send).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(send).toHaveBeenCalledWith(
            expect.objectContaining({ result: 'abandoned' }),
        );
    });

    it('файлы загрузились: момент начала замера — отдельной стадией', () => {
        const { tracker, send } = setup();
        now = 1200;
        tracker.start();
        now = 4000;
        tracker.failed();
        expect(send.mock.calls[0]?.[0].stages).toStrictEqual([
            { stage: 'scripts-loaded', seconds: 1.2 },
        ]);
    });

    it('до start и после cancel ничего не шлётся', () => {
        const idle = setup();
        idle.tracker.shown(DETAILS);
        expect(idle.send).not.toHaveBeenCalled();

        const cancelled = setup();
        cancelled.tracker.start();
        cancelled.tracker.cancel();
        cancelled.tracker.failed();
        vi.advanceTimersByTime(FIRST_LOAD_WATCHDOG_MS);
        expect(cancelled.send).not.toHaveBeenCalled();
    });

    it('стадия document — из таймингов навигации, и старого интерфейса', () => {
        vi.stubGlobal('performance', {
            timing: { navigationStart: 100, domContentLoadedEventEnd: 900 },
        });
        const { tracker, send } = setup();
        tracker.start();
        tracker.failed();
        expect(send.mock.calls[0]?.[0].stages).toStrictEqual([
            { stage: 'document', seconds: 0.8 },
            { stage: 'scripts-loaded', seconds: 0 },
        ]);
    });

    it('без performance часы идут по Date.now', () => {
        vi.setSystemTime(1_000_000);
        const send = vi.fn<(report: FirstLoadReport) => unknown>();
        const tracker = createFirstLoadTracker({ front: 'konstructor', send });
        tracker.start();
        vi.setSystemTime(1_002_000);
        tracker.failed();
        expect(send.mock.calls[0]?.[0]).toMatchObject({
            result: 'error',
            seconds: 2,
        });
    });

    it('ошибки отправки, часов и подписки глотаются', async () => {
        const thrown = setup(
            vi.fn(() => {
                throw new Error('send');
            }),
        );
        thrown.tracker.start();
        expect(() => thrown.tracker.shown(DETAILS)).not.toThrow();

        const rejected = setup(vi.fn(() => Promise.reject(new Error('send'))));
        rejected.tracker.start();
        expect(() => rejected.tracker.failed()).not.toThrow();
        await vi.advanceTimersByTimeAsync(0);

        vi.stubGlobal('addEventListener', () => {
            throw new Error('dom');
        });
        const broken = createFirstLoadTracker({
            front: 'kpi-sales',
            send: vi.fn(),
            clock: () => {
                throw new Error('clock');
            },
        });
        expect(() => {
            broken.start();
            broken.mark('filter');
            broken.shown(DETAILS);
        }).not.toThrow();
    });
});
