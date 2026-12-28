import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    BROWSER_UI_PX,
    SMALL_FRAME_CHECK_MS,
    SMALL_FRAME_MIN_HEIGHT,
    isBrowserWindowMinimized,
    isDetailTabPlacement,
    smallFrameHeight,
    watchSmallFrameHeight,
} from '../small-frame.util';

describe('smallFrameHeight', () => {
    it('окно браузера за вычетом его интерфейса', () => {
        expect(smallFrameHeight(1032, 1032)).toBe(1032 - BROWSER_UI_PX);
    });

    it('окно на полэкрана — высота по окну браузера, размер монитора её не меняет', () => {
        expect(smallFrameHeight(800, 1032)).toBe(800 - BROWSER_UI_PX);
    });

    it('нет размеров окна — по экрану; низкое окно — не ниже пола', () => {
        expect(smallFrameHeight(0, 1000)).toBe(1000 - BROWSER_UI_PX);
        expect(smallFrameHeight(500, 1000)).toBe(SMALL_FRAME_MIN_HEIGHT);
    });
});

describe('isBrowserWindowMinimized', () => {
    it.each([
        ['свёрнутое окно Chrome на Windows', 39, true],
        ['обычное окно', 1040, false],
        ['окно на полэкрана', 520, false],
        ['размера окна нет', 0, false],
    ])('%s', (_title, outerHeight, expected) => {
        expect(isBrowserWindowMinimized(outerHeight)).toBe(expected);
    });
});

describe('watchSmallFrameHeight', () => {
    const OUTER = 1040;

    /** Окно фрейма: высота фрейма меняется вместе с подгонкой. */
    const stubWindow = () => {
        const fake = {
            outerHeight: OUTER,
            innerHeight: 600,
            screen: { availHeight: OUTER },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        vi.stubGlobal('window', fake);
        const fitter = {
            fitToHeight: vi.fn(async (height: number) => {
                fake.innerHeight = height;
                return true;
            }),
        };
        return { fake, fitter };
    };

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('без своей цели — прежнее правило: окно минус запас, повторно Битрикс не дёргаем', async () => {
        const { fitter } = stubWindow();

        const stop = watchSmallFrameHeight(fitter);
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_CHECK_MS * 3);
        stop();

        expect(fitter.fitToHeight).toHaveBeenCalledTimes(1);
        expect(fitter.fitToHeight).toHaveBeenCalledWith(OUTER - BROWSER_UI_PX);
    });

    it('цель null — высоту не трогаем; цель появилась — ставим её', async () => {
        const { fitter } = stubWindow();
        let target: number | null = null;

        const stop = watchSmallFrameHeight(fitter, SMALL_FRAME_CHECK_MS, () => target);
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_CHECK_MS * 3);
        expect(fitter.fitToHeight).not.toHaveBeenCalled();

        target = 700;
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_CHECK_MS);
        stop();

        expect(fitter.fitToHeight).toHaveBeenCalledTimes(1);
        expect(fitter.fitToHeight).toHaveBeenCalledWith(700);
    });

    it('окно свернули и развернули: высота фрейма всё это время прежняя', async () => {
        const { fake, fitter } = stubWindow();

        const stop = watchSmallFrameHeight(fitter);
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_CHECK_MS);
        fake.outerHeight = 39;
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_CHECK_MS * 5);
        fake.outerHeight = OUTER;
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_CHECK_MS * 2);
        stop();

        expect(fitter.fitToHeight).toHaveBeenCalledTimes(1);
        expect(fake.innerHeight).toBe(OUTER - BROWSER_UI_PX);
    });

    it('отписка останавливает сверку окна', async () => {
        const { fake, fitter } = stubWindow();

        const stop = watchSmallFrameHeight(fitter);
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_CHECK_MS);
        stop();
        fake.outerHeight = 900;
        await vi.advanceTimersByTimeAsync(SMALL_FRAME_CHECK_MS * 3);

        expect(fitter.fitToHeight).toHaveBeenCalledTimes(1);
        expect(fake.removeEventListener).toHaveBeenCalledTimes(2);
    });
});

describe('isDetailTabPlacement', () => {
    it('вкладки карточек — маленький экран', () => {
        expect(isDetailTabPlacement('CRM_DEAL_DETAIL_TAB')).toBe(true);
        expect(isDetailTabPlacement('CRM_COMPANY_DETAIL_TAB')).toBe(true);
        expect(isDetailTabPlacement('CRM_DEAL_DETAIL_ACTIVITY')).toBe(false);
        expect(isDetailTabPlacement(undefined)).toBe(false);
    });
});
