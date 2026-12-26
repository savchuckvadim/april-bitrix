import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MEASURE_TIMEOUT_MS, createFrameMeasurer } from '../small-frame-measure';

interface FakeEntry {
    boundingClientRect: { top: number; height: number };
    intersectionRect: { top: number; height: number };
}

/** Фрейм высотой 910, верх на 322 px за экраном. */
const CUT_ENTRY: FakeEntry = {
    boundingClientRect: { top: 0, height: 910 },
    intersectionRect: { top: 322, height: 588 },
};

const stubDocument = () => {
    const target = { setAttribute: vi.fn(), style: { cssText: '' }, remove: vi.fn() };
    const body = { appendChild: vi.fn() };
    vi.stubGlobal('document', { body, createElement: () => target });
    return { target, body };
};

/** Наблюдатель: отдаёт запись со следующим кадром; `entry === null` — молчит. */
const stubObserver = (entry: FakeEntry | null) => {
    const disconnect = vi.fn();
    class FakeObserver {
        disconnect = disconnect;

        constructor(
            private readonly callback: (entries: FakeEntry[], self: FakeObserver) => void,
        ) {}

        observe(): void {
            if (entry) setTimeout(() => this.callback([entry], this), 16);
        }
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    return disconnect;
};

describe('замер через IntersectionObserver', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('запись пришла: замер посчитан, наблюдатель отключён, таймер ожидания снят', async () => {
        stubDocument();
        const disconnect = stubObserver(CUT_ENTRY);
        const measurer = createFrameMeasurer();

        const pending = measurer.measure();
        await vi.advanceTimersByTimeAsync(16);

        await expect(pending).resolves.toEqual({ cutTop: 322, visible: 588, frameHeight: 910 });
        expect(disconnect).toHaveBeenCalledTimes(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('наблюдатель молчит: по истечении ожидания замера нет, наблюдатель отключён', async () => {
        stubDocument();
        const disconnect = stubObserver(null);
        const measurer = createFrameMeasurer();

        const pending = measurer.measure();
        await vi.advanceTimersByTimeAsync(MEASURE_TIMEOUT_MS);

        await expect(pending).resolves.toBeNull();
        expect(disconnect).toHaveBeenCalledTimes(1);
    });

    it('цель замера ставится в документ и убирается после выравнивания', () => {
        const { target, body } = stubDocument();
        stubObserver(CUT_ENTRY);

        const measurer = createFrameMeasurer();
        expect(body.appendChild).toHaveBeenCalledWith(target);

        measurer.dispose();
        expect(target.remove).toHaveBeenCalledTimes(1);
    });

    it('в браузере нет IntersectionObserver: замеров нет, документ не тронут', async () => {
        const { body } = stubDocument();

        const measurer = createFrameMeasurer();

        await expect(measurer.measure()).resolves.toBeNull();
        expect(body.appendChild).not.toHaveBeenCalled();
    });
});
