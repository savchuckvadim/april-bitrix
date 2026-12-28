/**
 * Сессия вкладки карточки: наблюдатель высоты фрейма и выравнивание карточки
 * под приложение. Одна на страницу приложения.
 *
 * `begin` зовётся один раз, как только известны фрейм и вид вкладки:
 *   - ставит наблюдатель высоты (`watchSmallFrameHeight`);
 *   - с `align: true` один раз выравнивает карточку: прокрутка к шапке
 *     приложения с полоской карточки `topGap` над ней, высота по видимой
 *     области без этой полоски. Пока идёт это выравнивание,
 *     `hold` поднят; сколько из-за него ждать с экраном загрузки, решает
 *     приложение.
 *
 * Дальше карточку двигает только `expand` (кнопка «Развернуть на весь
 * экран»): менеджер прокрутил карточку к вкладкам Битрикса — так и остаётся.
 *
 * Сбой выравнивания: высота возвращается (по калибровке, пока замеры её не
 * опровергли, иначе по прежнему правилу), в консоль уходит предупреждение, на
 * экране ошибок нет. Калибровка стирается, только когда замеры с ней
 * разошлись; временный сбой (вышло время, нет замеров, Битрикс не выполнил
 * команду) её не трогает. Сбой, при котором карточку успели прокрутить, идёт
 * в счёт, сбои автомата и временные считаются раздельно: после
 * `ALIGN_FAILURES_LIMIT` сбоев автомата или `ALIGN_TRANSIENT_LIMIT` временных
 * подряд выравнивание при входе по этому ключу неделю не запускается, иначе
 * карточка прыгала бы на каждом входе. Кнопка пробует всегда, успех счёт
 * обнуляет.
 *
 * Без рабочего localStorage (инкогнито, запрет сторонних данных во фрейме)
 * калибровку негде хранить, и каждый вход шёл бы с пробой. Поэтому вход
 * карточку не двигает, высота считается по прежнему правилу; кнопка работает.
 *
 * Каждая команда Битриксу ждёт ответа не дольше
 * `SMALL_FRAME_COMMAND_TIMEOUT_MS`: порт без ответа не оставляет
 * выравнивание «идущим» навсегда.
 *
 * С `align: false` (или выключателем в localStorage) поведение прежнее:
 * `watchSmallFrameHeight(port)`, без прокрутки и без кнопки.
 */
import { runAlign, type AlignOutcome } from './small-frame-align.runner';
import {
    countSmallFrameFailure,
    isAutoAlignSuspended,
    smallFrameTargetHeight,
    type AlignMode,
    type SmallFrameCalibration,
} from './small-frame-align.util';
import {
    clearSmallFrameFailures,
    isSmallFrameAlignSwitchedOff,
    isSmallFrameStorageWorking,
    readSmallFrameCalibration,
    readSmallFrameFailures,
    removeSmallFrameCalibration,
    writeSmallFrameCalibration,
    writeSmallFrameFailures,
} from './small-frame-calibration.storage';
import { createFrameMeasurer, type FrameMeasurer } from './small-frame-measure';
import {
    SMALL_FRAME_CHECK_MS,
    isBrowserWindowMinimized,
    smallFrameHeight,
    watchSmallFrameHeight,
    type FrameHeightFitter,
} from './small-frame.util';

/** Сколько одна команда Битриксу (высота, прокрутка) ждёт ответа: дальше она считается невыполненной. */
export const SMALL_FRAME_COMMAND_TIMEOUT_MS = 2000;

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
    /** Сколько пикселей карточки оставить видимыми над приложением; по умолчанию 0. */
    topGap?: number;
}

export interface SmallFrameSessionState {
    /** Выравнивание доступно: вкладка карточки во фрейме, `align` включён. */
    enabled: boolean;
    /** Выравнивание идёт. */
    running: boolean;
    /** Идёт выравнивание при входе: приложение может придержать экран загрузки. */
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

/** Ответ команды или false, если Битрикс не ответил за отведённое время либо отказал. */
const answered = (command: Promise<boolean>): Promise<boolean> =>
    new Promise(resolve => {
        const timer = setTimeout(() => resolve(false), SMALL_FRAME_COMMAND_TIMEOUT_MS);
        const finish = (ok: boolean): void => {
            clearTimeout(timer);
            resolve(ok);
        };
        command.then(finish, () => finish(false));
    });

/** Высота фрейма: отказ и молчание Битрикса — false. */
const fitFrame = (port: SmallFramePort, height: number): Promise<boolean> =>
    answered(Promise.resolve().then(() => port.fitToHeight(height)));

/** Прокрутка карточки: позиция целая (иначе SDK отклоняет); отказ и молчание — false. */
const scrollCard = (port: SmallFramePort, to: number): Promise<boolean> =>
    answered(
        Promise.resolve().then(async () => {
            const sent = port.scrollParentTo(Math.max(0, Math.round(to)));
            if (!sent) return false;
            await sent;
            return true;
        }),
    );

export const createSmallFrameSession = ({
    createMeasurer = createFrameMeasurer,
}: SmallFrameSessionDeps = {}): SmallFrameSession => {
    const listeners = new Set<() => void>();
    let state = IDLE;
    let port: SmallFramePort | null = null;
    let storageKey = '';
    let calibration: SmallFrameCalibration | null = null;
    let topGap = 0;
    /** Подгонка наблюдателя в пути: выравнивание ждёт её, чтобы высоты не перебили друг друга. */
    let pendingFit: Promise<boolean> = Promise.resolve(false);

    const patch = (next: Partial<SmallFrameSessionState>): void => {
        state = { ...state, ...next };
        listeners.forEach(listener => listener());
    };

    const align = async (activePort: SmallFramePort, mode: AlignMode): Promise<AlignOutcome> => {
        await pendingFit;
        const outerHeight = window.outerHeight;
        // окно без размеров или свёрнуто: мерить не от чего, остаётся прежнее правило
        if (!(outerHeight > 0) || isBrowserWindowMinimized(outerHeight)) {
            return { ok: false, reason: 'no-measure', refuted: false, moved: false };
        }
        const measurer = createMeasurer();
        try {
            return await runAlign(
                {
                    mode,
                    outerHeight,
                    baseHeight: smallFrameHeight(outerHeight, window.screen.availHeight),
                    dpr: window.devicePixelRatio || 1,
                    calibration,
                    topGap,
                },
                {
                    resize: height => fitFrame(activePort, height),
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

    /** Итог выравнивания: калибровка и счёт сбоев подряд. */
    const settle = (outcome: AlignOutcome): void => {
        // сравнение явное: пакет собирается и без strictNullChecks, там `if (outcome.ok)` тип не сужает
        if (outcome.ok === true) {
            calibration = outcome.calibration;
            writeSmallFrameCalibration(storageKey, outcome.calibration);
            clearSmallFrameFailures(storageKey);
            return;
        }
        if (outcome.refuted) {
            calibration = null;
            removeSmallFrameCalibration(storageKey);
        }
        if (outcome.moved) {
            // счёт читаем заново: пока страница была открыта, его могла изменить другая вкладка
            const failures = readSmallFrameFailures(storageKey);
            writeSmallFrameFailures(
                storageKey,
                countSmallFrameFailure(failures, outcome.reason, Date.now()),
            );
        }
        console.warn(
            `[small-frame] выравнивание вкладки карточки не удалось (${outcome.reason}): высота фрейма возвращена`,
        );
    };

    const run = async (mode: AlignMode): Promise<void> => {
        const activePort = port;
        if (!activePort || state.running) return;
        patch({ running: true, hold: mode === 'entry' });
        try {
            settle(await align(activePort, mode));
        } catch (error) {
            console.warn('[small-frame] выравнивание вкладки карточки упало', error);
        } finally {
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
            topGap = options.topGap ?? 0;
            const hasStorage = isSmallFrameStorageWorking();
            calibration = hasStorage ? readSmallFrameCalibration(storageKey) : null;
            patch({ enabled: true });
            if (!hasStorage) {
                console.warn(
                    '[small-frame] localStorage недоступен: выравнивание при входе не запускается, высота по прежнему правилу; кнопка «Развернуть на весь экран» работает',
                );
            } else if (isAutoAlignSuspended(readSmallFrameFailures(storageKey), Date.now())) {
                console.warn(
                    '[small-frame] выравнивание при входе на паузе после сбоев подряд; кнопка «Развернуть на весь экран» пробует всегда',
                );
            } else {
                // сначала выравнивание: наблюдатель стартует уже на паузе и высоту не перебивает
                void run('entry');
            }
            watchSmallFrameHeight(
                {
                    fitToHeight: height => {
                        pendingFit = fitFrame(nextPort, height);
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
                              topGap,
                          }),
            );
        },
        expand: () => (state.enabled ? run('expand') : Promise.resolve()),
        subscribe: listener => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        getSnapshot: () => state,
    };
};
