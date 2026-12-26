/**
 * Выравнивание вкладки карточки под приложение — чистая часть: решения по
 * замерам. Побочные эффекты (IntersectionObserver, вызовы Битрикса, хранилище)
 * живут в соседних файлах `small-frame-measure.ts`, `small-frame-align.runner.ts`,
 * `small-frame-calibration.storage.ts`, `small-frame-session.ts`.
 *
 * Что известно изнутри фрейма. Родитель на `setScroll` прокручивает документ
 * карточки по абсолютной позиции, а где в этом документе стоит верх нашего
 * фрейма и какой высоты видимая область — напрямую узнать нельзя. Зато
 * IntersectionObserver с корнем по умолчанию отдаёт видимую часть цели в
 * координатах фрейма, уже обрезанную окном верхнего уровня и всеми фреймами
 * по пути. Цель на весь фрейм даёт два числа:
 *
 *   cutTop  — сколько пикселей фрейма ушло за верх экрана;
 *   visible — сколько пикселей фрейма видно.
 *
 * Из них выводится всё остальное:
 *   - верх фрейма в документе карточки: `offset = scroll − cutTop`, пока верх
 *     срезан (`cutTop > 0`) и карточка действительно дошла до `scroll`;
 *   - высота видимой области: `V = visible`, пока фрейм выходит за её низ;
 *   - зазор над фреймом: `V − visible`, пока верх не срезан, фрейм выходит за
 *     низ и `V` известна.
 *
 * Найденную пару хранит калибровка `{ offset, browserUi = outerHeight − V }`.
 * Следующий вход проверяет её одним замером. Не сошлось (у другой сделки
 * шапка карточки выше или ниже) — замер проверки уже несёт поправку, и
 * прокрутка подводится от него. Проба с далёкой прокруткой нужна, только
 * когда калибровки нет или подводка от неё не сошлась.
 */
import { SMALL_FRAME_MIN_HEIGHT, smallFrameHeight } from './small-frame.util';

/** Насколько выше прежней цели делаем фрейм на время пробы: у карточки появляется запас прокрутки. */
export const ALIGN_PROBE_EXTRA = 800;

/** Куда прокручиваем карточку в пробе: заведомо ниже верха фрейма (в замере 12.11 он был 178). */
export const ALIGN_PROBE_SCROLL = 500;

/** Запас высоты при проверке калибровки: фрейм выходит за низ видимой области, и её высота видна в замере. */
export const ALIGN_CHECK_MARGIN = 48;

/**
 * На сколько подводка заходит дальше зазора над фреймом: верх фрейма уходит
 * за экран, и срез даёт его положение точно. Меньше запаса высоты проверки,
 * чтобы фрейм и после этого шага выходил за низ видимой области.
 */
export const ALIGN_ADVANCE_OVERSHOOT = 24;

/** Срез верха в пределах пикселя: фрейм стоит у верха экрана. */
export const ALIGN_CUT_TOLERANCE = 1;

/** Допуск на высоту видимой области и фрейма. */
export const ALIGN_SIZE_TOLERANCE = 2;

/** Сколько раз подводим прокрутку к верху фрейма. */
export const ALIGN_MAX_STEPS = 4;

/** Сколько раз перемеряем шаг, когда замер похож на устаревший. */
export const ALIGN_MAX_RETRIES = 2;

/** Видимая область ниже этого — замер неправдоподобен. */
export const ALIGN_MIN_VIEWPORT = 200;

/** Столько сбоев подряд — и автоматическое выравнивание по этому ключу встаёт на паузу. */
export const ALIGN_FAILURES_LIMIT = 2;

/** На сколько встаёт на паузу автоматическое выравнивание после сбоев подряд: 7 дней. */
export const ALIGN_SUSPEND_MS = 7 * 24 * 60 * 60 * 1000;

/** Верх фрейма в документе карточки дальше этого — запись калибровки испорчена. */
const MAX_OFFSET = 5000;

/** Два замера считаются одинаковыми в пределах полупикселя. */
const SAME_MEASURE_TOLERANCE = 0.5;

/** Прямоугольник из записи IntersectionObserver: только то, что читает расчёт. */
export interface MeasureRect {
    top: number;
    height: number;
}

/** Замер фрейма. Все числа в пикселях фрейма. */
export interface FrameMeasure {
    /** Сколько пикселей фрейма ушло за верх видимой области. */
    cutTop: number;
    /** Высота видимой части фрейма. */
    visible: number;
    /** Высота самого фрейма. */
    frameHeight: number;
}

/**
 * Замер из записи наблюдателя: `bounding` — цель на весь фрейм, `intersection`
 * — её видимая часть. null — фрейм скрыт или целиком за экраном: мерить нечего.
 */
export const frameMeasureOf = (
    bounding: MeasureRect,
    intersection: MeasureRect,
): FrameMeasure | null => {
    if (!(bounding.height > 0) || !(intersection.height > 0)) return null;
    return {
        cutTop: Math.max(0, intersection.top - bounding.top),
        visible: intersection.height,
        frameHeight: bounding.height,
    };
};

/** Положение фрейма на экране то же: срез верха и видимая высота совпали. */
export const isSamePosition = (a: FrameMeasure, b: FrameMeasure): boolean =>
    Math.abs(a.cutTop - b.cutTop) <= SAME_MEASURE_TOLERANCE &&
    Math.abs(a.visible - b.visible) <= SAME_MEASURE_TOLERANCE;

/** Родитель применяет прокрутку и размер не сразу: замер готов, когда два подряд совпали. */
export const isSameMeasure = (a: FrameMeasure, b: FrameMeasure): boolean =>
    isSamePosition(a, b) &&
    Math.abs(a.frameHeight - b.frameHeight) <= SAME_MEASURE_TOLERANCE;

/** Что запомнено о вкладке карточки на этом портале. */
export interface SmallFrameCalibration {
    /** Верх фрейма в документе карточки: с этой прокруткой шапка приложения стоит у верха экрана. */
    offset: number;
    /** Всё, что окно браузера отнимает у видимой области: `outerHeight − V`. */
    browserUi: number;
    /** Масштаб, при котором мерили: смена масштаба страницы меняет оба числа. */
    dpr: number;
}

/** Ключ калибровки: портал и вид вкладки (у сделки и компании шапка карточки своя). */
export const smallFrameCalibrationKey = (domain: string, placement: string): string =>
    `april:small-frame:v1:${domain}:${placement}`;

/** Ключ счётчика сбоев: рядом с калибровкой, чтобы стирание калибровки его не трогало. */
export const smallFrameFailuresKey = (calibrationKey: string): string => `${calibrationKey}:fails`;

const isFiniteNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

const parseRecord = (raw: string | null | undefined): Record<string, unknown> | null => {
    if (!raw) return null;
    try {
        const data: unknown = JSON.parse(raw);
        return typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : null;
    } catch {
        return null;
    }
};

/** Запись из хранилища; любая странность — калибровки нет. */
export const parseSmallFrameCalibration = (
    raw: string | null | undefined,
): SmallFrameCalibration | null => {
    const record = parseRecord(raw);
    if (!record) return null;
    const { offset, browserUi, dpr } = record;
    if (!isFiniteNumber(offset) || !isFiniteNumber(browserUi) || !isFiniteNumber(dpr)) return null;
    if (offset < 0 || offset > MAX_OFFSET || dpr <= 0) return null;
    return { offset, browserUi, dpr };
};

/** Калибровка годится, пока масштаб тот же, что при замере. */
export const isCalibrationFor = (calibration: SmallFrameCalibration, dpr: number): boolean =>
    Math.abs(calibration.dpr - dpr) < 0.01;

/** Сбои выравнивания подряд по одному ключу (портал и вид вкладки). */
export interface SmallFrameFailures {
    /** Сколько сбоев подряд. */
    count: number;
    /** Когда был последний, мс с начала эпохи. */
    at: number;
}

/** Запись счётчика из хранилища; любая странность — сбоев не было. */
export const parseSmallFrameFailures = (
    raw: string | null | undefined,
): SmallFrameFailures | null => {
    const record = parseRecord(raw);
    if (!record) return null;
    const { count, at } = record;
    if (!isFiniteNumber(count) || !isFiniteNumber(at) || count < 1) return null;
    return { count, at };
};

/** Ещё один сбой подряд. */
export const countSmallFrameFailure = (
    failures: SmallFrameFailures | null,
    now: number,
): SmallFrameFailures => ({ count: (failures?.count ?? 0) + 1, at: now });

/**
 * Автоматическое выравнивание на паузе: сбоев подряд набралось на предел, и с
 * последнего прошло меньше недели. Карточка у такого портала прыгала бы на
 * каждом входе. Кнопка «Развернуть на весь экран» пробует всегда.
 */
export const isAutoAlignSuspended = (failures: SmallFrameFailures | null, now: number): boolean =>
    failures !== null &&
    failures.count >= ALIGN_FAILURES_LIMIT &&
    now - failures.at < ALIGN_SUSPEND_MS;

/** Высота фрейма под видимую область; пол тот же, что у прежнего правила. */
export const frameHeightForViewport = (viewport: number): number =>
    Math.max(SMALL_FRAME_MIN_HEIGHT, Math.round(viewport));

export interface SmallFrameTargetInput {
    outerHeight: number;
    availHeight: number;
    dpr: number;
    calibration: SmallFrameCalibration | null;
}

/**
 * Цель наблюдателя высоты: с калибровкой — измеренная видимая область
 * (`outerHeight − browserUi`), без неё или при другом масштабе — прежнее
 * правило `smallFrameHeight`.
 */
export const smallFrameTargetHeight = ({
    outerHeight,
    availHeight,
    dpr,
    calibration,
}: SmallFrameTargetInput): number => {
    const legacy = smallFrameHeight(outerHeight, availHeight);
    if (!calibration || !(outerHeight > 0) || !isCalibrationFor(calibration, dpr)) return legacy;
    const viewport = outerHeight - calibration.browserUi;
    return viewport >= ALIGN_MIN_VIEWPORT ? frameHeightForViewport(viewport) : legacy;
};

/** Фрейм стоит у верха экрана и видно ровно `viewport` пикселей. */
export const isAlignedTo = (measure: FrameMeasure, viewport: number): boolean =>
    measure.cutTop <= ALIGN_CUT_TOLERANCE &&
    Math.abs(measure.visible - viewport) <= ALIGN_SIZE_TOLERANCE;

/** Верх фрейма в документе карточки: прокрутка минус срезанная часть. */
export const offsetFromCut = (scroll: number, cutTop: number): number =>
    Math.round(scroll - cutTop);

/**
 * Высота видимой области из замера. Читается, только когда фрейм выходит за
 * её низ: иначе `visible` — это остаток самого фрейма. Округление вниз: лучше
 * недобрать пиксель, чем срезать низ приложения.
 */
export const viewportFromMeasure = (measure: FrameMeasure): number | null => {
    const frameEndsInside =
        measure.cutTop + measure.visible >= measure.frameHeight - ALIGN_CUT_TOLERANCE;
    if (frameEndsInside) return null;
    const viewport = Math.floor(measure.visible);
    return viewport >= ALIGN_MIN_VIEWPORT ? viewport : null;
};

/** Что сделать с карточкой: выставить высоту фрейма или прокрутить её документ. */
export type AlignCommand =
    | { kind: 'resize'; height: number }
    | { kind: 'scroll'; to: number };

/**
 * place — кнопка: карточка ставится в запомненное положение, высота фрейма не
 * меняется; check — проверка калибровки с запасом высоты; probe — проба с
 * заведомо далёкой прокруткой; approach — подводка прокрутки к верху фрейма;
 * confirm — итоговая высота после пробы выставлена, контрольный замер.
 */
export type AlignPhase = 'place' | 'check' | 'probe' | 'approach' | 'confirm';

export interface AlignState {
    phase: AlignPhase;
    /** Куда просили прокрутить карточку. */
    scroll: number;
    /** Какую высоту фрейма просили. */
    frameHeight: number;
    /** Высота видимой области: из калибровки или из замера; null — ещё не измерена. */
    viewport: number | null;
    /** Сколько раз прокрутку уже подводили. */
    steps: number;
    /** Сколько раз этот шаг перемеряли. */
    retries: number;
    /** Замер до команд этого шага: то же положение после них — похоже на устаревший замер. */
    before: FrameMeasure | null;
    /** Проба уже была: следующий сбой окончательный. */
    probed: boolean;
    /** Замеры разошлись с калибровкой: подводка от неё не сошлась. */
    refuted: boolean;
}

export type AlignFailure =
    /** Наблюдатель не дал записей или замеры не сошлись. */
    | 'no-measure'
    /** Фрейм не принял высоту. */
    | 'resize-ignored'
    /** Верх фрейма не ушёл за экран даже при пробе. */
    | 'probe-no-cut'
    /** Фрейм не вышел за низ экрана: высоту видимой области не узнать. */
    | 'viewport-unknown'
    /** У верха экрана видно больше, чем известная высота области. */
    | 'viewport-changed'
    /** Расчёт дал прокрутку выше начала документа. */
    | 'offset-out-of-range'
    /** Подводка не сошлась за отведённые шаги. */
    | 'steps-limit'
    /** Итоговая высота выставлена, а замер с ней не сходится. */
    | 'confirm-mismatch'
    /** Вышло время. */
    | 'timeout'
    /** Битрикс не выполнил команду (фрейм скрыт, вне фрейма). */
    | 'command-failed';

export type AlignStep =
    /** Выполнить команды и замерить. */
    | { kind: 'run'; state: AlignState; commands: AlignCommand[] }
    /** Готово: выполнить `commands` (итоговая высота), калибровку сохранить. */
    | {
          kind: 'done';
          height: number;
          calibration: SmallFrameCalibration;
          commands: AlignCommand[];
      }
    /** Откат к прежнему правилу. */
    | { kind: 'fail'; reason: AlignFailure };

/**
 * entry — вход в приложение: калибровка проверяется строго, фрейм на время
 * проверки чуть выше видимой области (идёт под экраном загрузки).
 * expand — кнопка «Развернуть на весь экран»: приложение открыто, запас
 * высоты мигнул бы его низом. Карточка ставится в запомненное положение без
 * смены высоты; строгая проверка идёт, только если положение не сошлось.
 */
export type AlignMode = 'entry' | 'expand';

export interface AlignContext {
    mode: AlignMode;
    outerHeight: number;
    /** Высота фрейма по прежнему правилу: от неё проба, к ней откат без калибровки. */
    baseHeight: number;
    dpr: number;
    calibration: SmallFrameCalibration | null;
}

const resizeTo = (height: number): AlignCommand => ({ kind: 'resize', height });
const scrollTo = (to: number): AlignCommand => ({ kind: 'scroll', to });
const fail = (reason: AlignFailure): AlignStep => ({ kind: 'fail', reason });

/** Высота видимой области по калибровке; null — калибровки под этот масштаб нет. */
const calibratedViewport = (ctx: AlignContext): number | null => {
    const { calibration } = ctx;
    if (!calibration || !isCalibrationFor(calibration, ctx.dpr)) return null;
    const viewport = Math.round(ctx.outerHeight - calibration.browserUi);
    return viewport >= ALIGN_MIN_VIEWPORT ? viewport : null;
};

/** Тот же шаг ещё раз: замер мог прийти раньше, чем родитель применил команду. */
const remeasure = (state: AlignState, reason: AlignFailure): AlignStep =>
    state.retries >= ALIGN_MAX_RETRIES
        ? fail(reason)
        : { kind: 'run', state: { ...state, retries: state.retries + 1 }, commands: [] };

/** Положение то же, что до команд шага: родитель мог ещё не показать их результат. */
const looksStale = (state: AlignState, measure: FrameMeasure): boolean =>
    state.before !== null &&
    state.retries < ALIGN_MAX_RETRIES &&
    isSamePosition(state.before, measure);

/**
 * Проба: фрейм намного выше окна, карточка прокручена заведомо ниже его
 * верха. `refuted` — до неё дошли от калибровки, с которой замеры разошлись.
 */
const probeStep = (ctx: AlignContext, refuted: boolean): AlignStep => {
    const frameHeight = ctx.baseHeight + ALIGN_PROBE_EXTRA;
    return {
        kind: 'run',
        state: {
            phase: 'probe',
            scroll: ALIGN_PROBE_SCROLL,
            frameHeight,
            viewport: null,
            steps: 0,
            retries: 0,
            before: null,
            probed: true,
            refuted,
        },
        commands: [resizeTo(frameHeight), scrollTo(ALIGN_PROBE_SCROLL)],
    };
};

/** Подводка от калибровки не сошлась — проба; после пробы сбой окончательный. */
const giveUp = (ctx: AlignContext, state: AlignState, reason: AlignFailure): AlignStep =>
    state.probed ? fail(reason) : probeStep(ctx, true);

/**
 * Положение найдено. После пробы высота фрейма меняется на сотни пикселей —
 * итог проверяем замером. В остальных случаях положение уже проверено:
 * остаётся снять запас высоты, если он был.
 */
const settleStep = (
    ctx: AlignContext,
    state: AlignState,
    viewport: number,
    measure: FrameMeasure,
): AlignStep => {
    const height = frameHeightForViewport(viewport);
    if (state.probed) {
        return {
            kind: 'run',
            state: {
                ...state,
                phase: 'confirm',
                frameHeight: height,
                viewport,
                retries: 0,
                before: null,
            },
            commands: [resizeTo(height), scrollTo(state.scroll)],
        };
    }
    return {
        kind: 'done',
        height,
        calibration: {
            offset: state.scroll,
            browserUi: ctx.outerHeight - viewport,
            dpr: ctx.dpr,
        },
        commands:
            Math.abs(measure.frameHeight - height) > ALIGN_SIZE_TOLERANCE ? [resizeTo(height)] : [],
    };
};

/** Следующая подводка прокрутки по замеру `measure`; шаги кончились — проба или сбой. */
const approachStep = (
    ctx: AlignContext,
    state: AlignState,
    target: number,
    measure: FrameMeasure,
): AlignStep => {
    if (state.steps >= ALIGN_MAX_STEPS) return giveUp(ctx, state, 'steps-limit');
    const scroll = Math.round(target);
    if (scroll < 0) return giveUp(ctx, state, 'offset-out-of-range');
    return {
        kind: 'run',
        state: {
            ...state,
            phase: 'approach',
            scroll,
            steps: state.steps + 1,
            retries: 0,
            before: measure,
        },
        commands: [scrollTo(scroll)],
    };
};

/**
 * Поправка прокрутки по замеру.
 *
 * Верх срезан — положение фрейма известно точно: назад на срез. Фрейм при
 * этом накрыл экран — видимая высота и есть высота области.
 *
 * Верх у экрана, а видно меньше известной высоты области — над фреймом
 * осталась карточка. Зазор посчитан от известной высоты, а она могла
 * измениться, поэтому идём вперёд на зазор и чуть дальше
 * (`ALIGN_ADVANCE_OVERSHOOT`): следующий замер со срезом даст верх фрейма
 * точно. Видно больше известной высоты — она неверна, подводка не сошлась.
 */
const correctStep = (ctx: AlignContext, state: AlignState, measure: FrameMeasure): AlignStep => {
    if (measure.cutTop > ALIGN_CUT_TOLERANCE) {
        return approachStep(
            ctx,
            { ...state, viewport: viewportFromMeasure(measure) ?? state.viewport },
            state.scroll - measure.cutTop,
            measure,
        );
    }
    if (state.viewport === null) {
        const viewport = viewportFromMeasure(measure);
        return viewport === null
            ? giveUp(ctx, state, 'viewport-unknown')
            : settleStep(ctx, state, viewport, measure);
    }
    const gap = state.viewport - measure.visible;
    if (gap > ALIGN_SIZE_TOLERANCE) {
        return approachStep(ctx, state, state.scroll + gap + ALIGN_ADVANCE_OVERSHOOT, measure);
    }
    if (gap < -ALIGN_SIZE_TOLERANCE) return giveUp(ctx, state, 'viewport-changed');
    return settleStep(ctx, state, state.viewport, measure);
};

/**
 * Строгая проверка калибровки: фрейм чуть выше запомненной видимой области,
 * карточка прокручена в запомненный верх. `before` — замер до этих команд.
 */
const checkStep = (
    offset: number,
    viewport: number,
    before: FrameMeasure | null,
): AlignStep => {
    const frameHeight = frameHeightForViewport(viewport) + ALIGN_CHECK_MARGIN;
    return {
        kind: 'run',
        state: {
            phase: 'check',
            scroll: offset,
            frameHeight,
            viewport,
            steps: 0,
            retries: 0,
            before,
            probed: false,
            refuted: false,
        },
        commands: [resizeTo(frameHeight), scrollTo(offset)],
    };
};

/**
 * Первый шаг по замеру `current`, снятому до любых команд.
 *
 * Калибровки под этот масштаб нет — проба.
 * Вход (`entry`) — строгая проверка калибровки.
 * Кнопка (`expand`) — карточка ставится в запомненное положение, высота
 * фрейма остаётся итоговой. Фрейм уже стоит как надо — команд нет вовсе.
 */
export const startAlign = (ctx: AlignContext, current: FrameMeasure): AlignStep => {
    const viewport = calibratedViewport(ctx);
    const { calibration } = ctx;
    if (viewport === null || !calibration) return probeStep(ctx, false);
    if (ctx.mode === 'entry') return checkStep(calibration.offset, viewport, current);

    const height = frameHeightForViewport(viewport);
    const hasHeight = Math.abs(current.frameHeight - height) <= ALIGN_SIZE_TOLERANCE;
    if (hasHeight && isAlignedTo(current, viewport)) {
        return { kind: 'done', height, calibration, commands: [] };
    }
    const toOffset = scrollTo(calibration.offset);
    return {
        kind: 'run',
        state: {
            phase: 'place',
            scroll: calibration.offset,
            frameHeight: height,
            viewport,
            steps: 0,
            retries: 0,
            before: current,
            probed: false,
            refuted: false,
        },
        commands: hasHeight ? [toOffset] : [resizeTo(height), toOffset],
    };
};

/**
 * Кнопка: карточка в запомненном положении. Сошлось — готово, высоту никто
 * не трогал. Не сошлось — калибровка устарела: строгая проверка, как на входе.
 */
const afterPlace = (ctx: AlignContext, state: AlignState, measure: FrameMeasure): AlignStep => {
    if (state.viewport === null) return giveUp(ctx, state, 'viewport-unknown');
    if (isAlignedTo(measure, state.viewport)) {
        return settleStep(ctx, state, state.viewport, measure);
    }
    if (looksStale(state, measure)) return remeasure(state, 'no-measure');
    // прокрутка та же, меняется только высота: с прежним замером сравнивать нечего
    return checkStep(state.scroll, state.viewport, null);
};

/**
 * Зазор над фреймом ровно в запомненный верх: так выглядит карточка, которая
 * ещё стоит в самом начале, — родитель не успел показать прокрутку.
 */
const looksUnscrolled = (state: AlignState, measure: FrameMeasure): boolean =>
    state.viewport !== null &&
    state.retries < ALIGN_MAX_RETRIES &&
    measure.cutTop <= ALIGN_CUT_TOLERANCE &&
    Math.abs(state.viewport - measure.visible - state.scroll) <= ALIGN_SIZE_TOLERANCE;

/**
 * Проверка калибровки. Сошлась — готово, остаётся снять запас высоты. Не
 * сошлась — замер уже несёт поправку (срез верха или зазор над фреймом):
 * подводка идёт от него, без пробы.
 */
const afterCheck = (ctx: AlignContext, state: AlignState, measure: FrameMeasure): AlignStep => {
    if (state.viewport !== null && isAlignedTo(measure, state.viewport)) {
        return settleStep(ctx, state, state.viewport, measure);
    }
    if (looksStale(state, measure) || looksUnscrolled(state, measure)) {
        return remeasure(state, 'no-measure');
    }
    return correctStep(ctx, state, measure);
};

/** Срез появился — известен верх фрейма (и видимая область, если фрейм её накрыл). */
const afterProbe = (ctx: AlignContext, state: AlignState, measure: FrameMeasure): AlignStep => {
    if (measure.cutTop <= ALIGN_CUT_TOLERANCE) return remeasure(state, 'probe-no-cut');
    return approachStep(
        ctx,
        { ...state, viewport: viewportFromMeasure(measure) },
        offsetFromCut(state.scroll, measure.cutTop),
        measure,
    );
};

/**
 * Подводка. Положение слово в слово как до прокрутки — родитель мог ещё не
 * показать её результат: перемеряем. Так же выглядит упор в конец документа,
 * поэтому после повторов замеру верим.
 */
const afterApproach = (ctx: AlignContext, state: AlignState, measure: FrameMeasure): AlignStep => {
    if (looksStale(state, measure)) return remeasure(state, 'no-measure');
    return correctStep(ctx, state, measure);
};

/** Итог после пробы: фрейм у верха экрана и виден на всю видимую область. */
const afterConfirm = (ctx: AlignContext, state: AlignState, measure: FrameMeasure): AlignStep => {
    if (state.viewport === null || !isAlignedTo(measure, state.viewport)) {
        return remeasure(state, 'confirm-mismatch');
    }
    return {
        kind: 'done',
        height: state.frameHeight,
        calibration: {
            offset: state.scroll,
            browserUi: ctx.outerHeight - state.viewport,
            dpr: ctx.dpr,
        },
        commands: [],
    };
};

/**
 * Шаг автомата: замер после команд прошлого шага → следующее действие.
 * `measure === null` — наблюдатель не дал записей или замеры не сошлись.
 */
export const nextAlign = (
    ctx: AlignContext,
    state: AlignState,
    measure: FrameMeasure | null,
): AlignStep => {
    if (!measure) return fail('no-measure');
    // фрейм ещё прежней высоты: родитель не успел применить размер
    if (Math.abs(measure.frameHeight - state.frameHeight) > ALIGN_SIZE_TOLERANCE) {
        return remeasure(state, 'resize-ignored');
    }
    switch (state.phase) {
        case 'place':
            return afterPlace(ctx, state, measure);
        case 'check':
            return afterCheck(ctx, state, measure);
        case 'probe':
            return afterProbe(ctx, state, measure);
        case 'approach':
            return afterApproach(ctx, state, measure);
        case 'confirm':
            return afterConfirm(ctx, state, measure);
    }
};

export interface RollbackInput {
    /** Замеры разошлись с калибровкой: высота по ней больше не годится. */
    refuted: boolean;
    /**
     * Карточка стоит на пробной прокрутке: последняя наша команда прокрутки —
     * проба, и замер после неё устойчив.
     */
    parked: boolean;
}

/**
 * Откат. Высота — по калибровке, пока замеры её не опровергли, иначе по
 * прежнему правилу. Карточку наверх возвращаем только с пробной прокрутки:
 * туда её увели мы, и там шапка приложения срезана. В остальных случаях
 * прокрутку не трогаем: её мог вести сам менеджер.
 */
export const rollbackCommands = (
    ctx: AlignContext,
    { refuted, parked }: RollbackInput,
): AlignCommand[] => {
    const viewport = refuted ? null : calibratedViewport(ctx);
    const height = viewport === null ? ctx.baseHeight : frameHeightForViewport(viewport);
    return parked ? [resizeTo(height), scrollTo(0)] : [resizeTo(height)];
};
