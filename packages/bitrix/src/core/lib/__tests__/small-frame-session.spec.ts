import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALIGN_PROBE_SCROLL, smallFrameCalibrationKey } from '../small-frame-align.util';
import { SMALL_FRAME_ALIGN_SWITCH_KEY } from '../small-frame-calibration.storage';
import {
    SMALL_FRAME_HOLD_MAX_MS,
    createSmallFrameSession,
    type SmallFramePort,
} from '../small-frame-session';
import { BROWSER_UI_PX } from '../small-frame.util';
import { applyCommand, fakeCard, measureCard, type FakeCard } from './fake-card';

const KEY = smallFrameCalibrationKey('portal.bitrix24.ru', 'CRM_DEAL_DETAIL_TAB');
const OUTER = 1040;
const LEGACY_HEIGHT = OUTER - BROWSER_UI_PX;
const CALIBRATION = { offset: 178, browserUi: 121, dpr: 1 };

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

const sessionOf = (card: FakeCard) =>
    createSmallFrameSession({
        createMeasurer: () => ({
            measure: async () => measureCard(card),
            dispose: () => undefined,
        }),
    });

const scrollsOf = (port: ReturnType<typeof portOf>): number[] =>
    port.scrollParentTo.mock.calls.map(([to]) => to);

describe('сессия вкладки карточки', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('вход: экран загрузки держится, пока карточка встаёт к шапке приложения; калибровка сохранена', async () => {
        const card = fakeCard();
        const { items } = stubWindow(card);
        const port = portOf(card);
        const session = sessionOf(card);
        const listener = vi.fn();
        session.subscribe(listener);

        session.begin(port, { storageKey: KEY, align: true });
        expect(session.getSnapshot()).toEqual({ enabled: true, running: true, hold: true });

        await vi.advanceTimersByTimeAsync(3000);

        expect(session.getSnapshot()).toEqual({ enabled: true, running: false, hold: false });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
        expect(JSON.parse(items.get(KEY) ?? 'null')).toEqual(CALIBRATION);
        expect(listener).toHaveBeenCalled();
    });

    it('калибровка из хранилища: вход без пробы', async () => {
        const card = fakeCard();
        stubWindow(card, { [KEY]: JSON.stringify(CALIBRATION) });
        const port = portOf(card);

        sessionOf(card).begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        expect(scrollsOf(port)).not.toContain(ALIGN_PROBE_SCROLL);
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

    it('менеджер прокрутил карточку к вкладкам Битрикса: сама сессия её не возвращает, кнопка возвращает', async () => {
        const card = fakeCard();
        stubWindow(card);
        const port = portOf(card);
        const session = sessionOf(card);
        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(3000);

        card.scroll = 0;
        await vi.advanceTimersByTimeAsync(5000);
        expect(card.scroll).toBe(0);

        const expanding = session.expand();
        // кнопка экран загрузки не поднимает
        expect(session.getSnapshot()).toEqual({ enabled: true, running: true, hold: false });
        await vi.advanceTimersByTimeAsync(3000);
        await expanding;

        expect(card).toMatchObject({ scroll: 178, frame: 919 });
        expect(session.getSnapshot()).toEqual({ enabled: true, running: false, hold: false });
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

        expect(session.getSnapshot()).toEqual({ enabled: true, running: false, hold: false });
        expect(scrollsOf(port)).toHaveLength(scrolls);
    });

    it('сбой: предупреждение в консоль, калибровка стёрта, высота по прежнему правилу, кнопка остаётся', async () => {
        // шапка карточки выше пробной прокрутки: верх фрейма за экран не уходит
        const card = fakeCard({ offset: 640 });
        const { items } = stubWindow(card, { [KEY]: JSON.stringify(CALIBRATION) });
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const port = portOf(card);
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(5000);

        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]?.[0]).toContain('probe-no-cut');
        expect(items.has(KEY)).toBe(false);
        expect(card).toMatchObject({ scroll: 0, frame: LEGACY_HEIGHT });
        expect(session.getSnapshot()).toEqual({ enabled: true, running: false, hold: false });
    });

    it('Битрикс не отвечает: экран загрузки отпускается по пределу ожидания', async () => {
        const card = fakeCard();
        stubWindow(card);
        const port: SmallFramePort = {
            fitToHeight: () => new Promise<boolean>(() => undefined),
            scrollParentTo: () => Promise.resolve(),
        };
        const session = sessionOf(card);

        session.begin(port, { storageKey: KEY, align: true });
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_HOLD_MAX_MS + 100);

        expect(session.getSnapshot()).toEqual({ enabled: true, running: true, hold: false });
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
