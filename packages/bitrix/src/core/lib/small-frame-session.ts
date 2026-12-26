/**
 * Сессия вкладки карточки: наблюдатель высоты фрейма и выравнивание карточки
 * под приложение. Одна на страницу приложения.
 *
 * `begin` зовётся один раз, как только известны фрейм и вид вкладки:
 *   - ставит наблюдатель высоты (`watchSmallFrameHeight`);
 *   - с `align: true` один раз выравнивает карточку: прокрутка ровно к шапке
 *     приложения, высота по видимой области. Пока идёт это первое
 *     выравнивание, `hold` просит приложение не гасить экран загрузки.
 *
 * Дальше карточку двигает только `expand` (кнопка «Развернуть на весь
 * экран»): менеджер прокрутил карточку к вкладкам Битрикса — так и остаётся.
 * Сбой выравнивания возвращает прежнее правило высоты, калибровка стирается,
 * в консоль уходит предупреждение; на экране ошибок нет.
 *
 * С `align: false` (или выключателем в localStorage) поведение прежнее:
 * `watchSmallFrameHeight(port)`, без прокрутки и без кнопки.
 */
import { runAlign, type AlignOutcome } from './small-frame-align.runner';
import { smallFrameTargetHeight, type SmallFrameCalibration } from './small-frame-align.util';
import {
    isSmallFrameAlignSwitchedOff,
    readSmallFrameCalibration,
    removeSmallFrameCalibration,
    writeSmallFrameCalibration,
} from './small-frame-calibration.storage';
import { createFrameMeasurer, type FrameMeasurer } from './small-frame-measure';
import {
    SMALL_FRAME_CHECK_MS,
    smallFrameHeight,
    watchSmallFrameHeight,
    type FrameHeightFitter,
} from './small-frame.util';

/** Экран загрузки держим не дольше этого, даже если выравнивание ещё идёт. */
export const SMALL_FRAME_HOLD_MAX_MS = 6000;

/** Что сессии нужно от Битрикса (подходит `BitrixBaseApi`). */
export interface SmallFramePort extends FrameHeightFitter {
    /** Прокрутка документа карточки по абсолютной позиции; null — вне фрейма. */
    scrollParentTo(scroll: number): Promise<unknown> | null;
}

export interface SmallFrameSessionOptions {
    /** Ключ калибровки: `smallFrameCalibrationKey(domain, placement)`. */
    storageKey: string;
    /** Выравнивать карточку под приложение; false — только прежнее правило высоты. */
    align: boolean;
}

export interface SmallFrameSessionState {
    /** Выравнивание доступно: вкладка карточки во фрейме, `align` включён. */
    enabled: boolean;
    /** Выравнивание идёт. */
    running: boolean;
    /** Идёт первое выравнивание: экран загрузки пока не гасить. */
    hold: boolean;
}

export interface SmallFrameSession {
    begin(port: SmallFramePort, options: SmallFrameSessionOptions): void;
    /** Выровнять заново (кнопка); пока идёт выравнивание, вызов ничего не делает. */
    expand(): Promise<void>;
    subscribe(listener: () => void): () => void;
    getSnapshot(): SmallFrameSessionState;
}

export interface SmallFrameSessionDeps {
    /** Замерщик на одно выравнивание; по умолчанию IntersectionObserver. */
    createMeasurer?: () => FrameMeasurer;
}

const IDLE: SmallFrameSessionState = { enabled: false, running: false, hold: false };

const pause = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

/** Прокрутка карточки: позиция целая (иначе SDK отклоняет), сбой — false. */
const scrollCard = async (port: SmallFramePort, to: number): Promise<boolean> => {
    try {
        const sent = port.scrollParentTo(Math.max(0, Math.round(to)));
        if (!sent) return false;
        await sent;
        return true;
    } catch {
        return false;
    }
};

export const createSmallFrameSession = ({
    createMeasurer = createFrameMeasurer,
}: SmallFrameSessionDeps = {}): SmallFrameSession => {
    const listeners = new Set<() => void>();
    let state = IDLE;
    let port: SmallFramePort | null = null;
    let storageKey = '';
    let calibration: SmallFrameCalibration | null = null;
    /** Подгонка наблюдателя в пути: выравнивание ждёт её, чтобы высоты не перебили друг друга. */
    let pendingFit: Promise<boolean> = Promise.resolve(false);

    const patch = (next: Partial<SmallFrameSessionState>): void => {
        state = { ...state, ...next };
        listeners.forEach(listener => listener());
    };

    const align = async (activePort: SmallFramePort): Promise<AlignOutcome> => {
        await pendingFit;
        const outerHeight = window.outerHeight;
        // окно без размеров: мерить не от чего, остаётся прежнее правило
        if (!(outerHeight > 0)) return { ok: false, reason: 'no-measure' };
        const measurer = createMeasurer();
        try {
            return await runAlign(
                {
                    outerHeight,
                    baseHeight: smallFrameHeight(outerHeight, window.screen.availHeight),
                    dpr: window.devicePixelRatio || 1,
                    calibration,
                },
                {
                    resize: height => activePort.fitToHeight(height),
                    scroll: to => scrollCard(activePort, to),
                    measure: measurer.measure,
                    pause,
                    now: Date.now,
                },
            );
        } finally {
            measurer.dispose();
        }
    };

    const run = async (holdLoader: boolean): Promise<void> => {
        const activePort = port;
        if (!activePort || state.running) return;
        patch({ running: true, hold: holdLoader });
        const holdLimit = holdLoader
            ? setTimeout(() => patch({ hold: false }), SMALL_FRAME_HOLD_MAX_MS)
            : undefined;
        try {
            const outcome = await align(activePort);
            // сравнение явное: пакет собирается и без strictNullChecks, там `if (outcome.ok)` тип не сужает
            if (outcome.ok === true) {
                calibration = outcome.calibration;
                writeSmallFrameCalibration(storageKey, outcome.calibration);
            } else {
                calibration = null;
                removeSmallFrameCalibration(storageKey);
                console.warn(
                    `[small-frame] выравнивание вкладки карточки не удалось (${outcome.reason}): высота по прежнему правилу`,
                );
            }
        } catch (error) {
            calibration = null;
            removeSmallFrameCalibration(storageKey);
            console.warn('[small-frame] выравнивание вкладки карточки упало', error);
        } finally {
            clearTimeout(holdLimit);
            patch({ running: false, hold: false });
        }
    };

    return {
        begin: (nextPort, options) => {
            // один раз на страницу: повторная инициализация приложения карточку не двигает
            if (port) return;
            port = nextPort;
            const alignEnabled = options.align && !isSmallFrameAlignSwitchedOff();
            if (!alignEnabled) {
                watchSmallFrameHeight(nextPort);
                return;
            }
            storageKey = options.storageKey;
            calibration = readSmallFrameCalibration(storageKey);
            patch({ enabled: true });
            // сначала выравнивание: наблюдатель стартует уже на паузе и высоту не перебивает
            void run(true);
            watchSmallFrameHeight(
                {
                    fitToHeight: height => {
                        pendingFit = nextPort.fitToHeight(height).catch(() => false);
                        return pendingFit;
                    },
                },
                SMALL_FRAME_CHECK_MS,
                () =>
                    state.running
                        ? null
                        : smallFrameTargetHeight({
                              outerHeight: window.outerHeight,
                              availHeight: window.screen.availHeight,
                              dpr: window.devicePixelRatio || 1,
                              calibration,
                          }),
            );
        },
        expand: () => (state.enabled ? run(false) : Promise.resolve()),
        subscribe: listener => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        getSnapshot: () => state,
    };
};
