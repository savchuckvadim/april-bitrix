import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FirstLoadReport } from '../first-load.contract';
import { createFirstLoadTracker } from '../first-load-tracker';

/*
 * Отметка «вкладка была в фоне»: по ней медленные открытия в фоновой
 * вкладке отделяются от медленных на глазах у человека.
 */

const DETAILS = { delivery: 'ws', source: 'server' } as const;

let visibility: 'visible' | 'hidden';
let onChange: (() => void) | null;

const show = (next: 'visible' | 'hidden') => {
    visibility = next;
    onChange?.();
};

const setup = () => {
    const send = vi.fn<(report: FirstLoadReport) => unknown>();
    const tracker = createFirstLoadTracker({
        front: 'kpi-sales',
        send,
        clock: () => 0,
    });
    return { tracker, tabOf: () => send.mock.calls[0]?.[0].tab };
};

beforeEach(() => {
    vi.useFakeTimers();
    visibility = 'visible';
    onChange = null;
    vi.stubGlobal('document', {
        get visibilityState() {
            return visibility;
        },
        addEventListener: (_name: string, fn: () => void) => {
            onChange = fn;
        },
        removeEventListener: () => {
            onChange = null;
        },
    });
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('вкладка за время первой загрузки', () => {
    it('всё время на экране — visible', () => {
        const { tracker, tabOf } = setup();
        tracker.start();
        tracker.shown(DETAILS);
        expect(tabOf()).toBe('visible');
    });

    it('открыта сразу в фоне — hidden', () => {
        visibility = 'hidden';
        const { tracker, tabOf } = setup();
        tracker.start();
        show('visible');
        tracker.shown(DETAILS);
        expect(tabOf()).toBe('hidden');
    });

    it('ушла в фон и вернулась до цифр — hidden, подписка снята', () => {
        const { tracker, tabOf } = setup();
        tracker.start();
        show('hidden');
        show('visible');
        tracker.shown(DETAILS);
        expect(tabOf()).toBe('hidden');
        expect(onChange).toBeNull();
    });

    it('документа нет — visible, замер не падает', () => {
        vi.stubGlobal('document', undefined);
        const { tracker, tabOf } = setup();
        tracker.start();
        tracker.shown(DETAILS);
        expect(tabOf()).toBe('visible');
    });
});
