import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ALIGN_FAILURES_LIMIT,
    ALIGN_PROBE_EXTRA,
    ALIGN_PROBE_SCROLL,
    ALIGN_SUSPEND_MS,
    ALIGN_TRANSIENT_LIMIT,
    smallFrameCalibrationKey,
    smallFrameFailuresKey,
} from '../small-frame-align.util';
import { SMALL_FRAME_ALIGN_SWITCH_KEY } from '../small-frame-calibration.storage';
import type { FrameMeasurer } from '../small-frame-measure';
import {
    SMALL_FRAME_COMMAND_TIMEOUT_MS,
    createSmallFrameSession,
    type SmallFramePort,
} from '../small-frame-session';
import { BROWSER_UI_PX } from '../small-frame.util';
import { applyCommand, fakeCard, measureCard, type FakeCard } from './fake-card';

const KEY = smallFrameCalibrationKey('portal.bitrix24.ru', 'CRM_DEAL_DETAIL_TAB');
const FAILS_KEY = smallFrameFailuresKey(KEY);
const OUTER = 1040;
const LEGACY_HEIGHT = OUTER - BROWSER_UI_PX;
const CALIBRATION = { offset: 178, browserUi: 121, dpr: 1 };
const START = new Date('2026-12-26T10:00:00Z');

/**
 * Окно фрейма: размеры браузера, высота самого фрейма — из модели карточки.
 * `isStorageClosed` — хранилище есть, но запись в него бросает ошибку
 * (инкогнито, запрет сторонних данных).
 */
const stubWindow = (
    card: FakeCard,
    stored: Record<string, string> = {},
    isStorageClosed = false,
) => {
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
                if (isStorageClosed) throw new Error('QuotaExceededError');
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

/** Наблюдатель отвечает на первый замер и замолкает: вкладку браузера увели в фон посреди выравнивания. */
const mutedAfterFirst = (card: FakeCard): FrameMeasurer => {
    let calls = 0;
    return {
        measure: async () => {
            calls += 1;
            return calls > 1 ? null : measureCard(card);
        },
        dispose: () => undefined,
    };
};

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

    it('Битрикс не отвечает: команда ждёт ответа не дольше своего предела, кнопка снова доступна', async () => {
        const card = fakeCard();
        stubWindow(card);
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const port: SmallFramePort = {
            fitToHeight: () => new Promise<boolean>(() => undefined),
            scrollParentTo: () => Promise.resolve(),
        };
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_COMMAND_TIMEOUT_MS - 100);
        expect(session.getSnapshot()).toEqual({ enabled: true, running: true, hold: true });

        // первая команда и откат высоты: по одному пределу на каждую
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_COMMAND_TIMEOUT_MS * 2 + 500);

        expect(session.getSnapshot()).toEqual(IDLE);
        expect(warn.mock.calls[0]?.[0]).toContain('command-failed');
    });

    it('полоска над приложением: карточка встаёт с ней, наблюдатель держит ту же высоту', async () => {
        const card = fakeCard();
        const { items } = stubWindow(card);
        const port = portOf(card);

        sessionOf(card).begin(port, { storageKey: KEY, align: true, topGap: 20 });
        await vi.advanceTimersByTimeAsync(3000);
        const fits = fitsOf(port).length;
        await vi.advanceTimersByTimeAsync(5000);

        expect(card).toMatchObject({ scroll: 158, frame: 899 });
        expect(fitsOf(port)).toHaveLength(fits);
        // калибровка от полоски не зависит: прежние записи браузеров годятся
        expect(storedOf(items, KEY)).toEqual(CALIBRATION);
    });

    it('окно браузера свернули и развернули: высота и прокрутка карточки на месте', async () => {
        const card = fakeCard();
        const { fake } = stubWindow(card);
        const port = portOf(card);
        sessionOf(card).begin(port, { storageKey: KEY, align: true, topGap: 20 });
        await vi.advanceTimersByTimeAsync(3000);
        const fits = fitsOf(port).length;
        const scrolls = scrollsOf(port).length;

        fake.outerHeight = 39;
        await vi.advanceTimersByTimeAsync(10_000);
        fake.outerHeight = OUTER;
        await vi.advanceTimersByTimeAsync(3000);

        expect(card).toMatchObject({ scroll: 158, frame: 899 });
        expect(fitsOf(port)).toHaveLength(fits);
        expect(scrollsOf(port)).toHaveLength(scrolls);
    });

    it('вход при свёрнутом окне: карточку не двигаем и калибровку по нему не считаем', async () => {
        const card = fakeCard();
        const { fake, items } = stubWindow(card);
        fake.outerHeight = 39;
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const port = portOf(card);
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true, topGap: 20 });
        await vi.advanceTimersByTimeAsync(3000);

        expect(port.fitToHeight).not.toHaveBeenCalled();
        expect(port.scrollParentTo).not.toHaveBeenCalled();
        expect(items.has(KEY)).toBe(false);
        expect(warn.mock.calls[0]?.[0]).toContain('no-measure');
        expect(session.getSnapshot()).toEqual(IDLE);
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
        expect(storedOf(items, FAILS_KEY)).toMatchObject({ logic: 1, transient: 0 });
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
            expect(storedOf(items, FAILS_KEY)).toMatchObject({ logic: entry, transient: 0 });
        }

        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });
        // экран загрузки не ждёт: выравнивание не начиналось
        expect(session.getSnapshot()).toEqual(IDLE);
        await vi.advanceTimersByTimeAsync(5000);

        expect(port.scrollParentTo).not.toHaveBeenCalled();
        expect(card).toMatchObject({ scroll: 0, frame: LEGACY_HEIGHT });
        expect(storedOf(items, FAILS_KEY)).toMatchObject({ logic: ALIGN_FAILURES_LIMIT });
    });

    it('через неделю выравнивание при входе пробует снова', async () => {
        const card = fakeCard();
        const failures = {
            logic: ALIGN_FAILURES_LIMIT,
            transient: 0,
            at: START.getTime() - ALIGN_SUSPEND_MS,
        };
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
        const failures = { logic: ALIGN_FAILURES_LIMIT, transient: 0, at: START.getTime() - 1000 };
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
        const failures = { logic: ALIGN_FAILURES_LIMIT, transient: 0, at: START.getTime() - 1000 };
        const { items } = stubWindow(card, { [FAILS_KEY]: JSON.stringify(failures) });
        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });

        const expanding = session.expand();
        await vi.advanceTimersByTimeAsync(5000);
        await expanding;

        expect(storedOf(items, FAILS_KEY)).toMatchObject({ logic: ALIGN_FAILURES_LIMIT + 1 });
    });

    it('счёт сбоев читается из хранилища заново: давно открытая страница чужой счёт не затирает', async () => {
        const card = tallHeaderCard();
        const failures = { logic: ALIGN_FAILURES_LIMIT, transient: 0, at: START.getTime() - 1000 };
        const { items } = stubWindow(card, { [FAILS_KEY]: JSON.stringify(failures) });
        const session = sessionOf(card);
        session.begin(portOf(card), { storageKey: KEY, align: true });

        // пока страница открыта, сбои записали другие вкладки
        items.set(FAILS_KEY, JSON.stringify({ logic: 5, transient: 1, at: START.getTime() }));
        const expanding = session.expand();
        await vi.advanceTimersByTimeAsync(5000);
        await expanding;

        expect(storedOf(items, FAILS_KEY)).toMatchObject({ logic: 6, transient: 1 });
    });

    it('временный сбой с прокруткой карточки: два входа подряд паузу не ставят', async () => {
        // каждый вход — новая страница со своей карточкой, хранилище общее
        let stored: Record<string, string> = {};
        for (let entry = 1; entry <= 2; entry += 1) {
            const card = fakeCard();
            const { items } = stubWindow(card, stored);
            const port = portOf(card);
            sessionOf(card, mutedAfterFirst(card)).begin(port, { storageKey: KEY, align: true });
            await vi.advanceTimersByTimeAsync(5000);

            expect(scrollsOf(port)).toContain(ALIGN_PROBE_SCROLL);
            expect(storedOf(items, FAILS_KEY)).toMatchObject({ logic: 0, transient: entry });
            // наблюдатель замолчал на пробной прокрутке: карточку вернули наверх
            expect(card.scroll).toBe(0);
            stored = Object.fromEntries(items);
        }

        // третий вход выравнивает как обычно, успех счёт обнуляет
        const card = fakeCard();
        const { items } = stubWindow(card, stored);
        sessionOf(card).begin(portOf(card), { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(5000);

        expect(card).toMatchObject({ scroll: 178, frame: 919 });
        expect(items.has(FAILS_KEY)).toBe(false);
    });

    it('пять временных сбоев подряд — пауза на неделю', async () => {
        const card = fakeCard();
        const failures = {
            logic: 0,
            transient: ALIGN_TRANSIENT_LIMIT - 1,
            at: START.getTime() - 1000,
        };
        const { items } = stubWindow(card, { [FAILS_KEY]: JSON.stringify(failures) });

        const failing = portOf(card);
        sessionOf(card, mutedAfterFirst(card)).begin(failing, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(5000);
        expect(storedOf(items, FAILS_KEY)).toMatchObject({ logic: 0, transient: ALIGN_TRANSIENT_LIMIT });

        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });
        expect(session.getSnapshot()).toEqual(IDLE);
        await vi.advanceTimersByTimeAsync(5000);

        expect(port.scrollParentTo).not.toHaveBeenCalled();
    });

    it('временный сбой без прокрутки карточки в счёт не идёт, сколько бы их ни было', async () => {
        const card = fakeCard();
        const { items } = stubWindow(card);

        for (let entry = 0; entry < ALIGN_TRANSIENT_LIMIT + 1; entry += 1) {
            sessionOf(card, SILENT_MEASURER).begin(portOf(card), { storageKey: KEY, align: true });
            await vi.advanceTimersByTimeAsync(3000);
        }

        expect(items.has(FAILS_KEY)).toBe(false);
    });
});

describe('хранилище недоступно', () => {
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

    it('вход карточку не двигает: высота по прежнему правилу, экран загрузки не ждёт', async () => {
        const card = fakeCard();
        const { items } = stubWindow(card, {}, true);
        const port = portOf(card);
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true });
        expect(session.getSnapshot()).toEqual(IDLE);
        await vi.advanceTimersByTimeAsync(3000);

        expect(port.scrollParentTo).not.toHaveBeenCalled();
        expect(card).toMatchObject({ scroll: 0, frame: LEGACY_HEIGHT });
        expect(vi.mocked(console.warn).mock.calls[0]?.[0]).toContain('localStorage');
        expect(items.size).toBe(0);
    });

    it('кнопка «Развернуть» работает: проба, карточка у шапки приложения', async () => {
        const card = fakeCard();
        stubWindow(card, {}, true);
        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        const expanding = session.expand();
        await vi.advanceTimersByTimeAsync(3000);
        await expanding;

        expect(card).toMatchObject({ scroll: 178, frame: 919 });
        expect(session.getSnapshot()).toEqual(IDLE);
        // калибровка живёт до перезагрузки страницы: высоту наблюдатель держит по ней
        await vi.advanceTimersByTimeAsync(2000);
        expect(card.frame).toBe(919);
    });

    it('хранилище, в которое запись молча теряется, тоже считается недоступным', async () => {
        const card = fakeCard();
        const fake = stubWindow(card).fake;
        fake.localStorage.setItem = () => undefined;
        const port = portOf(card);

        sessionOf(card).begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        expect(port.scrollParentTo).not.toHaveBeenCalled();
    });
});
