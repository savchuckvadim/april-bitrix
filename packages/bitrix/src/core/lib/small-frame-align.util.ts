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
 *   - высота видимой области: `V = visible`, пока фрейм выходит за её низ.
 *
 * Найденную пару хранит калибровка `{ offset, browserUi = outerHeight − V }`:
 * следующий вход проверяет её одним замером и пробу не повторяет.
 */
import { SMALL_FRAME_MIN_HEIGHT, smallFrameHeight } from './small-frame.util';

/** Насколько выше прежней цели делаем фрейм на время пробы: у карточки появляется запас прокрутки. */
export const ALIGN_PROBE_EXTRA = 800;

/** Куда прокручиваем карточку в пробе: заведомо ниже верха фрейма (в замере 12.11 он был 178). */
export const ALIGN_PROBE_SCROLL = 500;

/** Запас высоты при проверке калибровки: фрейм выходит за низ видимой области, и её высота видна в замере. */
export const ALIGN_CHECK_MARGIN = 48;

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

/** Родитель применяет прокрутку и размер не сразу: замер готов, когда два подряд совпали. */
export const isSameMeasure = (a: FrameMeasure, b: FrameMeasure): boolean =>
    Math.abs(a.cutTop - b.cutTop) <= SAME_MEASURE_TOLERANCE &&
    Math.abs(a.visible - b.visible) <= SAME_MEASURE_TOLERANCE &&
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

const isFiniteNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

/** Запись из хранилища; любая странность — калибровки нет. */
export const parseSmallFrameCalibration = (
    raw: string | null | undefined,
): SmallFrameCalibration | null => {
    if (!raw) return null;
    try {
        const data: unknown = JSON.parse(raw);
        if (typeof data !== 'object' || data === null) return null;
        const { offset, browserUi, dpr } = data as Record<string, unknown>;
        if (!isFiniteNumber(offset) || !isFiniteNumber(browserUi) || !isFiniteNumber(dpr)) {
            return null;
        }
        if (offset < 0 || offset > MAX_OFFSET || dpr <= 0) return null;
        return { offset, browserUi, dpr };
    } catch {
        return null;
    }
};

/** Калибровка годится, пока масштаб тот же, что при замере. */
export const isCalibrationFor = (calibration: SmallFrameCalibration, dpr: number): boolean =>
    Math.abs(calibration.dpr - dpr) < 0.01;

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
 * check — проверка калибровки; probe — проба с заведомо далёкой прокруткой;
 * approach — подводка прокрутки к верху фрейма; confirm — итоговая высота
 * выставлена, контрольный замер.
 */
export type AlignPhase = 'check' | 'probe' | 'approach' | 'confirm';

export interface AlignState {
    phase: AlignPhase;
    /** Куда просили прокрутить карточку. */
    scroll: number;
    /** Какую высоту фрейма просили. */
    frameHeight: number;
    /** Высота видимой области: из калибровки или из пробы; null — ещё не измерена. */
    viewport: number | null;
    /** Сколько раз прокрутку уже подводили. */
    steps: number;
    /** Сколько раз этот шаг перемеряли. */
    retries: number;
    /** Замер, по которому выбрана эта прокрутка: тот же после неё — похоже на устаревший. */
    before: FrameMeasure | null;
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
    /** У верха экрана видно больше, чем показала проба. */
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
    /** Готово: фрейм высотой `height`, калибровку сохранить. */
    | { kind: 'done'; height: number; calibration: SmallFrameCalibration }
    /** Откат к прежнему правилу. */
    | { kind: 'fail'; reason: AlignFailure };

export interface AlignContext {
    outerHeight: number;
    /** Высота фрейма по прежнему правилу: от неё проба, к ней откат. */
    baseHeight: number;
    dpr: number;
    calibration: SmallFrameCalibration | null;
}

const resizeTo = (height: number): AlignCommand => ({ kind: 'resize', height });
const scrollTo = (to: number): AlignCommand => ({ kind: 'scroll', to });
const fail = (reason: AlignFailure): AlignStep => ({ kind: 'fail', reason });

/** Тот же шаг ещё раз: замер мог прийти раньше, чем родитель применил команду. */
const remeasure = (state: AlignState, reason: AlignFailure): AlignStep =>
    state.retries >= ALIGN_MAX_RETRIES
        ? fail(reason)
        : { kind: 'run', state: { ...state, retries: state.retries + 1 }, commands: [] };

/** Проба: фрейм намного выше окна, карточка прокручена заведомо ниже его верха. */
const probeStep = (ctx: AlignContext): AlignStep => {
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
        },
        commands: [resizeTo(frameHeight), scrollTo(ALIGN_PROBE_SCROLL)],
    };
};

/** Положение найдено: ставим итоговую высоту и проверяем её одним замером. */
const confirmStep = (scroll: number, viewport: number): AlignStep => {
    const frameHeight = frameHeightForViewport(viewport);
    return {
        kind: 'run',
        state: {
            phase: 'confirm',
            scroll,
            frameHeight,
            viewport,
            steps: 0,
            retries: 0,
            before: null,
        },
        commands: [resizeTo(frameHeight), scrollTo(scroll)],
    };
};

/** Следующая подводка прокрутки по замеру `measure`; шаги кончились — сбой. */
const approachStep = (state: AlignState, target: number, measure: FrameMeasure): AlignStep => {
    if (state.steps >= ALIGN_MAX_STEPS) return fail('steps-limit');
    const scroll = Math.round(target);
    if (scroll < 0) return fail('offset-out-of-range');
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
 * Первый шаг. Есть калибровка под этот масштаб — проверяем её: фрейм чуть
 * выше запомненной видимой области, карточка прокручена в запомненный верх.
 * Калибровки нет — сразу проба.
 */
export const startAlign = (ctx: AlignContext): AlignStep => {
    const { calibration } = ctx;
    if (!calibration || !isCalibrationFor(calibration, ctx.dpr)) return probeStep(ctx);
    const viewport = Math.round(ctx.outerHeight - calibration.browserUi);
    if (viewport < ALIGN_MIN_VIEWPORT) return probeStep(ctx);
    const frameHeight = frameHeightForViewport(viewport) + ALIGN_CHECK_MARGIN;
    return {
        kind: 'run',
        state: {
            phase: 'check',
            scroll: calibration.offset,
            frameHeight,
            viewport,
            steps: 0,
            retries: 0,
            before: null,
        },
        commands: [resizeTo(frameHeight), scrollTo(calibration.offset)],
    };
};

/** Калибровка сошлась — итоговая высота; иначе перемерить и уйти в пробу. */
const afterCheck = (ctx: AlignContext, state: AlignState, measure: FrameMeasure): AlignStep => {
    if (state.viewport !== null && isAlignedTo(measure, state.viewport)) {
        return confirmStep(state.scroll, state.viewport);
    }
    return state.retries >= ALIGN_MAX_RETRIES ? probeStep(ctx) : remeasure(state, 'no-measure');
};

/** Срез появился — известен верх фрейма (и видимая область, если фрейм её накрыл). */
const afterProbe = (state: AlignState, measure: FrameMeasure): AlignStep => {
    if (measure.cutTop <= ALIGN_CUT_TOLERANCE) return remeasure(state, 'probe-no-cut');
    return approachStep(
        { ...state, viewport: viewportFromMeasure(measure) },
        offsetFromCut(state.scroll, measure.cutTop),
        measure,
    );
};

/**
 * Подводка. Верх срезан — карточка прокручена дальше верха фрейма (или не
 * дошла до пробы и расчёт перелетел): назад на срез. Верх у экрана, а видно
 * меньше, чем показала проба, — над фреймом осталась карточка: вперёд на зазор.
 *
 * Замер слово в слово как до прокрутки — родитель мог ещё не показать её
 * результат: перемеряем. Так же выглядит упор в конец документа, поэтому
 * после повторов замеру верим.
 */
const afterApproach = (state: AlignState, measure: FrameMeasure): AlignStep => {
    const looksStale = state.before !== null && isSameMeasure(state.before, measure);
    if (looksStale && state.retries < ALIGN_MAX_RETRIES) return remeasure(state, 'no-measure');
    if (measure.cutTop > ALIGN_CUT_TOLERANCE) {
        return approachStep(state, state.scroll - measure.cutTop, measure);
    }
    if (state.viewport === null) {
        const viewport = viewportFromMeasure(measure);
        return viewport === null ? fail('viewport-unknown') : confirmStep(state.scroll, viewport);
    }
    const gap = state.viewport - measure.visible;
    if (gap > ALIGN_SIZE_TOLERANCE) return approachStep(state, state.scroll + gap, measure);
    if (gap < -ALIGN_SIZE_TOLERANCE) return fail('viewport-changed');
    return confirmStep(state.scroll, state.viewport);
};

/** Итог: фрейм у верха экрана и виден на всю видимую область — калибровка в хранилище. */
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
        case 'check':
            return afterCheck(ctx, state, measure);
        case 'probe':
            return afterProbe(state, measure);
        case 'approach':
            return afterApproach(state, measure);
        case 'confirm':
            return afterConfirm(ctx, state, measure);
    }
};

/** Откат: прежняя высота; карточку возвращаем наверх, только если сами её двигали. */
export const rollbackCommands = (ctx: AlignContext, scrolled: boolean): AlignCommand[] =>
    scrolled ? [resizeTo(ctx.baseHeight), scrollTo(0)] : [resizeTo(ctx.baseHeight)];
