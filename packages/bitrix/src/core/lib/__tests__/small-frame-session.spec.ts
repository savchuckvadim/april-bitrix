import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ALIGN_FAILURES_LIMIT,
    ALIGN_PROBE_EXTRA,
    ALIGN_PROBE_SCROLL,
    ALIGN_SUSPEND_MS,
    smallFrameCalibrationKey,
    smallFrameFailuresKey,
} from '../small-frame-align.util';
import { SMALL_FRAME_ALIGN_SWITCH_KEY } from '../small-frame-calibration.storage';
import type { FrameMeasurer } from '../small-frame-measure';
import { createSmallFrameSession, type SmallFramePort } from '../small-frame-session';
import { BROWSER_UI_PX } from '../small-frame.util';
import { applyCommand, fakeCard, measureCard, type FakeCard } from './fake-card';

const KEY = smallFrameCalibrationKey('portal.bitrix24.ru', 'CRM_DEAL_DETAIL_TAB');
const FAILS_KEY = smallFrameFailuresKey(KEY);
const OUTER = 1040;
const LEGACY_HEIGHT = OUTER - BROWSER_UI_PX;
const CALIBRATION = { offset: 178, browserUi: 121, dpr: 1 };
const START = new Date('2026-12-26T10:00:00Z');

/** Окно фрейма: размеры браузера, высота самого фрейма — из модели карточки. */
const stubWindow = (card: FakeCard, stored: Record<string, string> = {}) => {
    const items = new Map(Object.entries(stored));
    const fake = {
        outerHeight: OUTER,
        get innerHeight() {
            return card.frame;
        },
        screen: { availHeight: OUTER },
        devicePixelRatio: 1,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        localStorage: {
            getItem: (key: string) => items.get(key) ?? null,
            setItem: (key: string, value: string) => {
                items.set(key, value);
            },
            removeItem: (key: string) => {
                items.delete(key);
            },
        },
    };
    vi.stubGlobal('window', fake);
    return { fake, items };
};

const portOf = (card: FakeCard) => ({
    fitToHeight: vi.fn(async (height: number) => {
        applyCommand(card, { kind: 'resize', height });
        return true;
    }),
    scrollParentTo: vi.fn((to: number) => {
        applyCommand(card, { kind: 'scroll', to });
        return Promise.resolve();
    }),
});

const honestMeasurer = (card: FakeCard): FrameMeasurer => ({
    measure: async () => measureCard(card),
    dispose: () => undefined,
});

/** Наблюдатель, от которого записи не приходят (фрейм скрыт, вкладка в фоне). */
const SILENT_MEASURER: FrameMeasurer = {
    measure: async () => null,
    dispose: () => undefined,
};

const sessionOf = (card: FakeCard, measurer: FrameMeasurer = honestMeasurer(card)) =>
    createSmallFrameSession({ createMeasurer: () => measurer });

const scrollsOf = (port: ReturnType<typeof portOf>): number[] =>
    port.scrollParentTo.mock.calls.map(([to]) => to);

const fitsOf = (port: ReturnType<typeof portOf>): number[] =>
    port.fitToHeight.mock.calls.map(([height]) => height);

const storedOf = (items: Map<string, string>, key: string): unknown =>
    JSON.parse(items.get(key) ?? 'null');

const IDLE = { enabled: true, running: false, hold: false };

describe('сессия вкладки карточки', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(START);
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('вход: пока карточка встаёт к шапке приложения, поднят hold; калибровка сохранена', async () => {
        const card = fakeCard();
        const { items } = stubWindow(card);
        const port = portOf(card);
        const session = sessionOf(card);
        const listener = vi.fn();
        session.subscribe(listener);

        session.begin(port, { storageKey: KEY, align: true });
        expect(session.getSnapshot()).toEqual({ enabled: true, running: true, hold: true });

        await vi.advanceTimersByTimeAsync(3000);

        expect(session.getSnapshot()).toEqual(IDLE);
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
        expect(storedOf(items, KEY)).toEqual(CALIBRATION);
        expect(listener).toHaveBeenCalled();
    });

    it('калибровка из хранилища: вход без пробы', async () => {
        const card = fakeCard();
        stubWindow(card, { [KEY]: JSON.stringify(CALIBRATION) });
        const port = portOf(card);

        sessionOf(card).begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        expect(scrollsOf(port)).toEqual([178]);
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('пока идёт выравнивание, наблюдатель высоты молчит и пробную высоту не перебивает', async () => {
        const card = fakeCard();
        stubWindow(card);
        const port = portOf(card);
        // замер приходит не сразу: выравнивание длится дольше периода наблюдателя
        const slow: FrameMeasurer = {
            measure: () =>
                new Promise(resolve => {
                    setTimeout(() => resolve(measureCard(card)), 300);
                }),
            dispose: () => undefined,
        };

        sessionOf(card, slow).begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(1500);

        // наблюдатель уже дважды сверял окно, а высоту ставило только выравнивание
        expect(fitsOf(port)).toEqual([LEGACY_HEIGHT + ALIGN_PROBE_EXTRA]);

        await vi.advanceTimersByTimeAsync(4000);
        expect(fitsOf(port)).not.toContain(LEGACY_HEIGHT);
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('после выравнивания наблюдатель держит измеренную высоту и карточку не прокручивает', async () => {
        const card = fakeCard();
        const { fake } = stubWindow(card);
        const port = portOf(card);
        sessionOf(card).begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);
        const scrolls = scrollsOf(port).length;

        // окно браузера стало ниже
        fake.outerHeight = 900;
        card.viewport = 900 - CALIBRATION.browserUi;
        await vi.advanceTimersByTimeAsync(1100);

        expect(card.frame).toBe(900 - CALIBRATION.browserUi);
        expect(scrollsOf(port)).toHaveLength(scrolls);
    });

    it('менеджер прокрутил карточку к вкладкам Битрикса: сама сессия её не возвращает, кнопка возвращает одной прокруткой', async () => {
        const card = fakeCard();
        stubWindow(card);
        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        card.scroll = 0;
        await vi.advanceTimersByTimeAsync(5000);
        expect(card.scroll).toBe(0);
        const fits = fitsOf(port).length;
        const scrolls = scrollsOf(port).length;

        const expanding = session.expand();
        // кнопка экран загрузки не поднимает
        expect(session.getSnapshot()).toEqual({ enabled: true, running: true, hold: false });
        await vi.advanceTimersByTimeAsync(3000);
        await expanding;

        expect(card).toMatchObject({ scroll: 178, frame: 919 });
        expect(session.getSnapshot()).toEqual(IDLE);
        // высоту фрейма кнопка не трогала: низ приложения не мигает
        expect(fitsOf(port)).toHaveLength(fits);
        expect(scrollsOf(port).slice(scrolls)).toEqual([178]);
    });

    it('повторный старт (приложение перечитали кнопкой ⟳) карточку не двигает', async () => {
        const card = fakeCard();
        stubWindow(card);
        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);
        const scrolls = scrollsOf(port).length;

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        expect(session.getSnapshot()).toEqual(IDLE);
        expect(scrollsOf(port)).toHaveLength(scrolls);
    });

    it('сессия экран загрузки сама не отпускает: сколько ждать выравнивание, решает приложение', async () => {
        const card = fakeCard();
        stubWindow(card);
        const port: SmallFramePort = {
            fitToHeight: () => new Promise<boolean>(() => undefined),
            scrollParentTo: () => Promise.resolve(),
        };
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(10_000);

        expect(session.getSnapshot()).toEqual({ enabled: true, running: true, hold: true });
    });

    it('align: false — прежнее поведение: высота «окно минус запас», без прокрутки и без кнопки', async () => {
        const card = fakeCard();
        stubWindow(card, { [KEY]: JSON.stringify(CALIBRATION) });
        const port = portOf(card);
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: false });
        await vi.advanceTimersByTimeAsync(3000);
        await session.expand();

        expect(session.getSnapshot()).toEqual({ enabled: false, running: false, hold: false });
        expect(card).toMatchObject({ scroll: 0, frame: LEGACY_HEIGHT });
        expect(port.scrollParentTo).not.toHaveBeenCalled();
    });

    it('выключатель в localStorage снимает выравнивание в этом браузере', async () => {
        const card = fakeCard();
        stubWindow(card, { [SMALL_FRAME_ALIGN_SWITCH_KEY]: 'off' });
        const port = portOf(card);
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        expect(session.getSnapshot().enabled).toBe(false);
        expect(card).toMatchObject({ scroll: 0, frame: LEGACY_HEIGHT });
        expect(port.scrollParentTo).not.toHaveBeenCalled();
    });
});

describe('память о сбое', () => {
    /** Шапка карточки выше пробной прокрутки: верх фрейма за экран не уходит, проба не удаётся. */
    const tallHeaderCard = (): FakeCard => fakeCard({ offset: 640 });

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(START);
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('временный сбой (наблюдатель молчит) калибровку не стирает и в счёт не идёт', async () => {
        const card = fakeCard({ scroll: 60 });
        const { items } = stubWindow(card, { [KEY]: JSON.stringify(CALIBRATION) });
        const port = portOf(card);
        const session = sessionOf(card, SILENT_MEASURER);

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        expect(console.warn).toHaveBeenCalledTimes(1);
        expect(vi.mocked(console.warn).mock.calls[0]?.[0]).toContain('no-measure');
        expect(storedOf(items, KEY)).toEqual(CALIBRATION);
        expect(items.has(FAILS_KEY)).toBe(false);
        // высота по калибровке, прокрутка менеджера на месте
        expect(card).toMatchObject({ scroll: 60, frame: 919 });
        expect(port.scrollParentTo).not.toHaveBeenCalled();
        expect(session.getSnapshot()).toEqual(IDLE);
    });

    it('замеры опровергли калибровку, и проба не удалась: калибровка стёрта, сбой записан', async () => {
        // шапка карточки ушла ниже пробной прокрутки, и видимая область стала выше
        const card = fakeCard({ offset: 640, viewport: 953, below: 400 });
        const { items } = stubWindow(card, { [KEY]: JSON.stringify(CALIBRATION) });
        const port = portOf(card);
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(5000);

        expect(vi.mocked(console.warn).mock.calls[0]?.[0]).toContain('probe-no-cut');
        expect(items.has(KEY)).toBe(false);
        expect(storedOf(items, FAILS_KEY)).toMatchObject({ count: 1 });
        expect(card).toMatchObject({ scroll: 0, frame: LEGACY_HEIGHT });
        expect(session.getSnapshot()).toEqual(IDLE);
    });

    it('два сбоя подряд — на третьем входе выравнивание не запускается, карточка не прыгает', async () => {
        const card = tallHeaderCard();
        const { items } = stubWindow(card);

        for (let entry = 1; entry <= ALIGN_FAILURES_LIMIT; entry += 1) {
            const port = portOf(card);
            sessionOf(card).begin(port, { storageKey: KEY, align: true });
            await vi.advanceTimersByTimeAsync(5000);
            expect(scrollsOf(port)).toContain(ALIGN_PROBE_SCROLL);
            expect(storedOf(items, FAILS_KEY)).toMatchObject({ count: entry });
        }

        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });
        // экран загрузки не ждёт: выравнивание не начиналось
        expect(session.getSnapshot()).toEqual(IDLE);
        await vi.advanceTimersByTimeAsync(5000);

        expect(port.scrollParentTo).not.toHaveBeenCalled();
        expect(card).toMatchObject({ scroll: 0, frame: LEGACY_HEIGHT });
        expect(storedOf(items, FAILS_KEY)).toMatchObject({ count: ALIGN_FAILURES_LIMIT });
    });

    it('через неделю выравнивание при входе пробует снова', async () => {
        const card = fakeCard();
        const failures = { count: ALIGN_FAILURES_LIMIT, at: START.getTime() - ALIGN_SUSPEND_MS };
        const { items } = stubWindow(card, { [FAILS_KEY]: JSON.stringify(failures) });
        const port = portOf(card);

        sessionOf(card).begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        expect(card).toMatchObject({ scroll: 178, frame: 919 });
        // успех счёт обнуляет
        expect(items.has(FAILS_KEY)).toBe(false);
    });

    it('кнопка пробует и на паузе; успех обнуляет счёт и возвращает выравнивание при входе', async () => {
        const card = fakeCard();
        const failures = { count: ALIGN_FAILURES_LIMIT, at: START.getTime() - 1000 };
        const { items } = stubWindow(card, { [FAILS_KEY]: JSON.stringify(failures) });
        const port = portOf(card);
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);
        expect(port.scrollParentTo).not.toHaveBeenCalled();

        const expanding = session.expand();
        await vi.advanceTimersByTimeAsync(3000);
        await expanding;

        expect(card).toMatchObject({ scroll: 178, frame: 919 });
        expect(items.has(FAILS_KEY)).toBe(false);
        expect(storedOf(items, KEY)).toEqual(CALIBRATION);

        // следующий вход (новая страница) выравнивает сам
        const nextCard = fakeCard();
        stubWindow(nextCard, Object.fromEntries(items));
        const nextPort = portOf(nextCard);
        sessionOf(nextCard).begin(nextPort, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);
        expect(scrollsOf(nextPort)).toEqual([178]);
    });

    it('неудачная попытка кнопкой тоже идёт в счёт', async () => {
        const card = tallHeaderCard();
        const failures = { count: ALIGN_FAILURES_LIMIT, at: START.getTime() - 1000 };
        const { items } = stubWindow(card, { [FAILS_KEY]: JSON.stringify(failures) });
        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });

        const expanding = session.expand();
        await vi.advanceTimersByTimeAsync(5000);
        await expanding;

        expect(storedOf(items, FAILS_KEY)).toMatchObject({ count: ALIGN_FAILURES_LIMIT + 1 });
    });
});
