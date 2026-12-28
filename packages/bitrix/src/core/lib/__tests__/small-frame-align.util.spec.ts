import { describe, expect, it } from 'vitest';
import {
    ALIGN_ADVANCE_OVERSHOOT,
    ALIGN_CHECK_MARGIN,
    ALIGN_FAILURES_LIMIT,
    ALIGN_GROW_EXTRAS,
    ALIGN_MAX_RETRIES,
    ALIGN_MAX_STEPS,
    ALIGN_PROBE_EXTRA,
    ALIGN_PROBE_SCROLL,
    ALIGN_SUSPEND_MS,
    ALIGN_TRACE_START,
    ALIGN_TRANSIENT_LIMIT,
    countSmallFrameFailure,
    frameHeightForViewport,
    frameMeasureOf,
    isAlignedTo,
    isAutoAlignSuspended,
    isCalibrationFor,
    isParkedAtProbe,
    isRestingAt,
    isSameMeasure,
    isSamePosition,
    isTransientFailure,
    nextAlign,
    offsetFromCut,
    parseSmallFrameCalibration,
    parseSmallFrameFailures,
    restingScroll,
    rollbackCommands,
    smallFrameCalibrationKey,
    smallFrameFailuresKey,
    smallFrameTargetHeight,
    startAlign,
    traceAfterScroll,
    viewportFromMeasure,
    type AlignCommand,
    type AlignContext,
    type AlignMode,
    type AlignState,
    type AlignStep,
    type AlignTrace,
    type SmallFrameCalibration,
} from '../small-frame-align.util';
import { BROWSER_UI_PX, SMALL_FRAME_MIN_HEIGHT } from '../small-frame.util';
import { applyCommand, fakeCard, measureCard, type FakeCard } from './fake-card';

const OUTER = 1040;
const BASE = OUTER - BROWSER_UI_PX;
const CALIBRATION: SmallFrameCalibration = { offset: 178, browserUi: 121, dpr: 1 };
const PROBE_JUMP: AlignCommand = { kind: 'scroll', to: ALIGN_PROBE_SCROLL };

const contextOf = (
    calibration: SmallFrameCalibration | null = null,
    mode: AlignMode = 'entry',
): AlignContext => ({
    mode,
    outerHeight: OUTER,
    baseHeight: BASE,
    dpr: 1,
    calibration,
    topGap: 0,
});

/** Замер модели; фрейм модели обязан быть виден. */
const currentOf = (card: FakeCard) => {
    const measure = measureCard(card);
    if (!measure) throw new Error('фрейм модели не виден');
    return measure;
};

/** Прогон автомата на модели карточки: команды применяются сразу, замер честный. */
const drive = (
    ctx: AlignContext,
    card: FakeCard,
): { step: AlignStep; commands: AlignCommand[] } => {
    const commands: AlignCommand[] = [];
    const apply = (list: AlignCommand[]): void => {
        for (const command of list) {
            applyCommand(card, command);
            commands.push(command);
        }
    };
    let step = startAlign(ctx, currentOf(card));
    for (let turn = 0; step.kind === 'run' && turn < 40; turn += 1) {
        apply(step.commands);
        step = nextAlign(ctx, step.state, measureCard(card));
    }
    if (step.kind === 'done') apply(step.commands);
    return { step, commands };
};

const scrollsOf = (commands: AlignCommand[]): AlignCommand[] =>
    commands.filter(command => command.kind === 'scroll');

const resizesOf = (commands: AlignCommand[]): AlignCommand[] =>
    commands.filter(command => command.kind === 'resize');

/** Подводка после пробы: фрейм намного выше окна. */
const approachState = (state: Partial<AlignState> = {}): AlignState => ({
    phase: 'approach',
    scroll: 178,
    frameHeight: BASE + ALIGN_PROBE_EXTRA,
    viewport: 919,
    steps: 1,
    retries: 0,
    before: null,
    anchored: true,
    probed: true,
    refuted: false,
    ...state,
});

describe('замер фрейма', () => {
    it('срез верха и видимая высота — из записи наблюдателя', () => {
        expect(frameMeasureOf({ top: 0, height: 910 }, { top: 322, height: 588 })).toEqual({
            cutTop: 322,
            visible: 588,
            frameHeight: 910,
        });
    });

    it('фрейм скрыт или целиком за экраном — замера нет', () => {
        expect(frameMeasureOf({ top: 0, height: 0 }, { top: 0, height: 0 })).toBeNull();
        expect(frameMeasureOf({ top: 0, height: 910 }, { top: 0, height: 0 })).toBeNull();
    });

    it('два замера совпали в пределах полупикселя — родитель применил команду', () => {
        const measure = { cutTop: 0, visible: 919, frameHeight: 919 };
        expect(isSameMeasure(measure, { ...measure, visible: 919.4 })).toBe(true);
        expect(isSameMeasure(measure, { ...measure, cutTop: 3 })).toBe(false);
        expect(isSameMeasure(measure, { ...measure, frameHeight: 910 })).toBe(false);
    });

    it('положение то же, даже когда высота фрейма уже другая', () => {
        const measure = { cutTop: 0, visible: 741, frameHeight: 919 };
        expect(isSamePosition(measure, { ...measure, frameHeight: 967 })).toBe(true);
        expect(isSamePosition(measure, { ...measure, visible: 919 })).toBe(false);
    });
});

describe('расчёт верха фрейма и видимой области', () => {
    it('верх фрейма в документе карточки — прокрутка минус срез', () => {
        expect(offsetFromCut(500, 322)).toBe(178);
        expect(offsetFromCut(500, 321.6)).toBe(178);
    });

    it('видимая область читается, пока фрейм выходит за её низ; дробь округляется вниз', () => {
        expect(viewportFromMeasure({ cutTop: 322, visible: 919.7, frameHeight: 1710 })).toBe(919);
        expect(viewportFromMeasure({ cutTop: 0, visible: 919, frameHeight: 1710 })).toBe(919);
    });

    it('низ фрейма виден — это остаток фрейма, высоту видимой области из него не взять', () => {
        expect(viewportFromMeasure({ cutTop: 0, visible: 910, frameHeight: 910 })).toBeNull();
        expect(viewportFromMeasure({ cutTop: 210, visible: 1500, frameHeight: 1710 })).toBeNull();
    });

    it('неправдоподобно низкая видимая область отбрасывается', () => {
        expect(viewportFromMeasure({ cutTop: 0, visible: 120, frameHeight: 1710 })).toBeNull();
    });

    it('проверка положения: срез до пикселя, высота до двух', () => {
        expect(isAlignedTo({ cutTop: 0.6, visible: 920.5, frameHeight: 967 }, 919)).toBe(true);
        expect(isAlignedTo({ cutTop: 2, visible: 919, frameHeight: 967 }, 919)).toBe(false);
        expect(isAlignedTo({ cutTop: 0, visible: 915, frameHeight: 967 }, 919)).toBe(false);
    });
});

describe('калибровка', () => {
    it('ключ — портал и вид вкладки', () => {
        expect(smallFrameCalibrationKey('portal.bitrix24.ru', 'CRM_DEAL_DETAIL_TAB')).toBe(
            'april:small-frame:v1:portal.bitrix24.ru:CRM_DEAL_DETAIL_TAB',
        );
    });

    it('запись читается обратно', () => {
        expect(parseSmallFrameCalibration(JSON.stringify(CALIBRATION))).toEqual(CALIBRATION);
    });

    it.each([
        ['пусто', null],
        ['не JSON', '{offset'],
        ['не объект', '178'],
        ['нет поля', JSON.stringify({ offset: 178, dpr: 1 })],
        ['строка вместо числа', JSON.stringify({ offset: '178', browserUi: 121, dpr: 1 })],
        ['верх фрейма меньше нуля', JSON.stringify({ offset: -5, browserUi: 121, dpr: 1 })],
        ['верх фрейма немыслимо далеко', JSON.stringify({ offset: 90000, browserUi: 121, dpr: 1 })],
        ['масштаб ноль', JSON.stringify({ offset: 178, browserUi: 121, dpr: 0 })],
    ])('испорченная запись (%s) — калибровки нет', (_title, raw) => {
        expect(parseSmallFrameCalibration(raw)).toBeNull();
    });

    it('годится только при том же масштабе страницы', () => {
        expect(isCalibrationFor(CALIBRATION, 1)).toBe(true);
        expect(isCalibrationFor(CALIBRATION, 1.1)).toBe(false);
    });

    it('высота фрейма под видимую область не опускается ниже пола', () => {
        expect(frameHeightForViewport(919)).toBe(919);
        expect(frameHeightForViewport(480)).toBe(SMALL_FRAME_MIN_HEIGHT);
    });

    it('цель наблюдателя: с калибровкой — измеренная высота, без неё — прежнее правило', () => {
        const sizes = { outerHeight: OUTER, availHeight: OUTER, dpr: 1, topGap: 0 };
        expect(smallFrameTargetHeight({ ...sizes, calibration: CALIBRATION })).toBe(919);
        expect(smallFrameTargetHeight({ ...sizes, calibration: null })).toBe(BASE);
    });

    it('цель наблюдателя: другой масштаб или окно без размеров — прежнее правило', () => {
        expect(
            smallFrameTargetHeight({
                outerHeight: OUTER,
                availHeight: OUTER,
                dpr: 1.25,
                calibration: CALIBRATION,
                topGap: 0,
            }),
        ).toBe(BASE);
        expect(
            smallFrameTargetHeight({
                outerHeight: 0,
                availHeight: 1000,
                dpr: 1,
                calibration: CALIBRATION,
                topGap: 0,
            }),
        ).toBe(1000 - BROWSER_UI_PX);
    });

    it('цель наблюдателя: полоска над приложением уменьшает только измеренную высоту', () => {
        const sizes = { outerHeight: OUTER, availHeight: OUTER, dpr: 1, topGap: 20 };
        expect(smallFrameTargetHeight({ ...sizes, calibration: CALIBRATION })).toBe(899);
        expect(smallFrameTargetHeight({ ...sizes, calibration: null })).toBe(BASE);
    });
});

describe('полоска карточки над приложением', () => {
    it('прокрутка отъезжает назад на полоску и не уходит выше начала карточки', () => {
        expect(restingScroll(178, 20)).toBe(158);
        expect(restingScroll(178, 0)).toBe(178);
        expect(restingScroll(12, 20)).toBe(0);
    });

    it.each([
        ['стоит с полоской', { cutTop: 0, visible: 899, frameHeight: 899 }, true],
        ['верх срезан', { cutTop: 15, visible: 884, frameHeight: 899 }, false],
        ['низ за экраном', { cutTop: 0, visible: 741, frameHeight: 899 }, false],
    ])('на месте ли фрейм: %s', (_title, measure, expected) => {
        expect(isRestingAt(measure, 919, 20)).toBe(expected);
    });

    it('окно ниже пола: фрейм выше видимой области, на месте он при видимом остатке', () => {
        const measure = { cutTop: 0, visible: 500, frameHeight: SMALL_FRAME_MIN_HEIGHT };
        expect(isRestingAt(measure, 520, 20)).toBe(true);
        expect(isRestingAt({ ...measure, visible: 400 }, 520, 20)).toBe(false);
    });
});

describe('память о сбоях', () => {
    const NOW = 1_800_000_000_000;

    it('ключ счётчика стоит рядом с ключом калибровки', () => {
        expect(smallFrameFailuresKey('april:small-frame:v1:p:CRM_DEAL_DETAIL_TAB')).toBe(
            'april:small-frame:v1:p:CRM_DEAL_DETAIL_TAB:fails',
        );
    });

    it.each(['no-measure', 'timeout', 'command-failed'] as const)(
        '%s — временный сбой: помешали обстоятельства',
        reason => {
            expect(isTransientFailure(reason)).toBe(true);
        },
    );

    it.each([
        'probe-no-cut',
        'steps-limit',
        'confirm-mismatch',
        'resize-ignored',
        'viewport-unknown',
        'viewport-changed',
        'offset-out-of-range',
    ] as const)('%s — сбой автомата: замеры были, положение не нашлось', reason => {
        expect(isTransientFailure(reason)).toBe(false);
    });

    it('сбои автомата и временные считаются раздельно, время последнего запоминается', () => {
        const first = countSmallFrameFailure(null, 'probe-no-cut', NOW);
        expect(first).toEqual({ logic: 1, transient: 0, at: NOW });

        const second = countSmallFrameFailure(first, 'timeout', NOW + 5);
        expect(second).toEqual({ logic: 1, transient: 1, at: NOW + 5 });

        expect(countSmallFrameFailure(second, 'steps-limit', NOW + 9)).toEqual({
            logic: 2,
            transient: 1,
            at: NOW + 9,
        });
    });

    it('запись счётчика читается обратно, испорченная — сбоев не было', () => {
        const failures = { logic: 1, transient: 3, at: NOW };
        expect(parseSmallFrameFailures(JSON.stringify(failures))).toEqual(failures);
        expect(parseSmallFrameFailures(null)).toBeNull();
        expect(parseSmallFrameFailures('{logic')).toBeNull();
        expect(parseSmallFrameFailures(JSON.stringify({ logic: 0, transient: 0, at: NOW }))).toBeNull();
        expect(parseSmallFrameFailures(JSON.stringify({ logic: '2', transient: 0, at: NOW }))).toBeNull();
        expect(parseSmallFrameFailures(JSON.stringify({ logic: -1, transient: 0, at: NOW }))).toBeNull();
        // запись прежнего вида, без раздельного счёта
        expect(parseSmallFrameFailures(JSON.stringify({ count: 2, at: NOW }))).toBeNull();
    });

    it('один сбой автомата выравнивание при входе не останавливает', () => {
        expect(isAutoAlignSuspended(null, NOW)).toBe(false);
        expect(
            isAutoAlignSuspended({ logic: ALIGN_FAILURES_LIMIT - 1, transient: 0, at: NOW }, NOW),
        ).toBe(false);
    });

    it('два сбоя автомата подряд — пауза на неделю, потом снова одна попытка', () => {
        const failures = { logic: ALIGN_FAILURES_LIMIT, transient: 0, at: NOW };

        expect(isAutoAlignSuspended(failures, NOW + 1)).toBe(true);
        expect(isAutoAlignSuspended(failures, NOW + ALIGN_SUSPEND_MS - 1)).toBe(true);
        expect(isAutoAlignSuspended(failures, NOW + ALIGN_SUSPEND_MS)).toBe(false);
        // попытка через неделю снова не удалась — ещё неделя
        const again = countSmallFrameFailure(failures, 'probe-no-cut', NOW + ALIGN_SUSPEND_MS);
        expect(isAutoAlignSuspended(again, NOW + ALIGN_SUSPEND_MS + 1)).toBe(true);
    });

    it('временные сбои: два входа на слабой машине паузу не ставят, предел — пять подряд', () => {
        let failures = null as ReturnType<typeof countSmallFrameFailure> | null;
        for (let entry = 1; entry < ALIGN_TRANSIENT_LIMIT; entry += 1) {
            failures = countSmallFrameFailure(failures, 'timeout', NOW + entry);
            expect(isAutoAlignSuspended(failures, NOW + entry)).toBe(false);
        }

        failures = countSmallFrameFailure(failures, 'no-measure', NOW + ALIGN_TRANSIENT_LIMIT);
        expect(failures).toMatchObject({ logic: 0, transient: ALIGN_TRANSIENT_LIMIT });
        expect(isAutoAlignSuspended(failures, NOW + ALIGN_TRANSIENT_LIMIT)).toBe(true);
    });

    it('часы перевели назад: запись со временем из будущего паузу не держит', () => {
        const failures = { logic: ALIGN_FAILURES_LIMIT, transient: 0, at: NOW };

        expect(isAutoAlignSuspended(failures, NOW)).toBe(true);
        expect(isAutoAlignSuspended(failures, NOW - 1)).toBe(false);
        expect(isAutoAlignSuspended(failures, NOW - ALIGN_SUSPEND_MS)).toBe(false);
    });
});

describe('вход с калибровкой', () => {
    it('калибровка верна: одна прокрутка в запомненный верх, пробы нет', () => {
        const card = fakeCard();
        const { step, commands } = drive(contextOf(CALIBRATION), card);

        expect(step).toEqual({
            kind: 'done',
            height: 919,
            calibration: CALIBRATION,
            commands: [{ kind: 'resize', height: 919 }],
        });
        expect(commands).toEqual([
            { kind: 'resize', height: 919 + ALIGN_CHECK_MARGIN },
            { kind: 'scroll', to: 178 },
            { kind: 'resize', height: 919 },
        ]);
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('у этой сделки шапка карточки выше: подводка вперёд до среза и назад, прыжка к 500 нет', () => {
        const card = fakeCard({ offset: 214 });
        const { step, commands } = drive(contextOf(CALIBRATION), card);

        expect(scrollsOf(commands)).toEqual([
            { kind: 'scroll', to: 178 },
            // зазор 36 и ещё чуть дальше: верх фрейма уходит за экран
            { kind: 'scroll', to: 178 + 36 + ALIGN_ADVANCE_OVERSHOOT },
            { kind: 'scroll', to: 214 },
        ]);
        expect(step).toMatchObject({
            kind: 'done',
            height: 919,
            calibration: { offset: 214, browserUi: 121 },
        });
        expect(card).toMatchObject({ scroll: 214, frame: 919 });
    });

    it('у этой сделки шапка карточки ниже: подводка назад на срез, прыжка к 500 нет', () => {
        const card = fakeCard({ offset: 150 });
        const { step, commands } = drive(contextOf(CALIBRATION), card);

        expect(scrollsOf(commands)).toEqual([
            { kind: 'scroll', to: 178 },
            { kind: 'scroll', to: 150 },
        ]);
        expect(step).toMatchObject({
            kind: 'done',
            height: 919,
            calibration: { offset: 150, browserUi: 121 },
        });
        expect(card).toMatchObject({ scroll: 150, frame: 919 });
    });

    it('видимая область стала ниже (появилась панель закладок): подводка находит её без пробы', () => {
        const card = fakeCard({ viewport: 885 });
        const { step, commands } = drive(contextOf(CALIBRATION), card);

        expect(scrollsOf(commands)).toEqual([
            { kind: 'scroll', to: 178 },
            // зазора над фреймом на деле нет: срез показывает и верх, и новую высоту области
            { kind: 'scroll', to: 178 + 34 + ALIGN_ADVANCE_OVERSHOOT },
            { kind: 'scroll', to: 178 },
        ]);
        expect(step).toMatchObject({
            kind: 'done',
            height: 885,
            calibration: { offset: 178, browserUi: OUTER - 885, dpr: 1 },
        });
        expect(card).toMatchObject({ scroll: 178, frame: 885 });
    });

    it('шапка карточки выше и видимая область выше разом: в чужое положение подводка не встаёт', () => {
        // зазор считался от прежней высоты области и вышел короче настоящего
        const card = fakeCard({ offset: 214, viewport: 929 });
        const { step } = drive(contextOf(CALIBRATION), card);

        expect(step).toMatchObject({
            kind: 'done',
            height: 929,
            calibration: { offset: 214, browserUi: OUTER - 929 },
        });
        expect(card).toMatchObject({ scroll: 214, frame: 929 });
    });

    it.each([
        // запаса высоты проверки хватило: фрейм и так выходит за низ экрана
        ['на 30 (скрыли панель закладок)', 30, [919 + ALIGN_CHECK_MARGIN, 949]],
        ['на 150', 150, [919 + ALIGN_CHECK_MARGIN, 919 + 200, 1069]],
        ['на 600 (окно развернули)', 600, [919 + ALIGN_CHECK_MARGIN, 919 + 200, 919 + 800, 1519]],
    ])(
        'видимая область стала выше %s: фрейм наращивается, прокрутки к 500 нет',
        (_title, growth, heights) => {
            const viewport = 919 + growth;
            // под фреймом карточка кончается: пока фрейм ниже области, до него не докрутить
            const card = fakeCard({ viewport, below: 0 });
            const { step, commands } = drive(contextOf(CALIBRATION), card);

            expect(commands).not.toContainEqual(PROBE_JUMP);
            // прокрутка всё время одна и та же — запомненный верх фрейма
            expect(scrollsOf(commands).every(command => command.kind === 'scroll' && command.to === 178)).toBe(true);
            expect(resizesOf(commands)).toEqual(heights.map(height => ({ kind: 'resize', height })));
            expect(step).toMatchObject({
                kind: 'done',
                height: viewport,
                calibration: { offset: 178, browserUi: OUTER - viewport },
            });
            expect(card).toMatchObject({ scroll: 178, frame: viewport });
        },
    );

    it('область выше, чем дотягивается наращивание, — проба', () => {
        const ctx = contextOf(CALIBRATION);
        // фрейм виден целиком и после последнего шага наращивания
        const whole = { cutTop: 0, visible: 919 + 800, frameHeight: 919 + 800 };
        const state: AlignState = {
            ...approachState({ probed: false }),
            phase: 'grow',
            frameHeight: 919 + 800,
        };

        expect(nextAlign(ctx, state, whole)).toMatchObject({
            kind: 'run',
            state: { phase: 'probe', refuted: true },
        });
    });

    it('после шага вперёд по зазору срез не появился и видно больше известного: проба, наращивать нечего', () => {
        const ctx = contextOf(CALIBRATION);
        // где верх фрейма — неизвестно: зазор считали от прежней высоты области
        const state = approachState({
            scroll: 630,
            frameHeight: 919 + ALIGN_CHECK_MARGIN,
            anchored: false,
            probed: false,
        });
        const more = { cutTop: 0, visible: 943, frameHeight: 919 + ALIGN_CHECK_MARGIN };

        expect(nextAlign(ctx, state, more)).toMatchObject({
            kind: 'run',
            state: { phase: 'probe', refuted: true },
        });
    });

    it('шаги наращивания — 200 и 800 px к цели', () => {
        expect(ALIGN_GROW_EXTRAS).toEqual([200, 800]);
    });

    it('калибровка снята при другом масштабе — сразу проба', () => {
        const card = fakeCard();
        const step = startAlign({ ...contextOf(CALIBRATION), dpr: 1.25 }, currentOf(card));

        expect(step).toMatchObject({
            kind: 'run',
            state: { phase: 'probe', probed: true, refuted: false },
        });
    });

    it('положение после команд то же, что до них: сначала повторный замер, потом подводка', () => {
        const ctx = contextOf(CALIBRATION);
        const before = { cutTop: 0, visible: 741, frameHeight: 919 };
        const stale = { ...before, frameHeight: 919 + ALIGN_CHECK_MARGIN };
        let step = startAlign(ctx, before);
        for (let retry = 0; retry < ALIGN_MAX_RETRIES; retry += 1) {
            if (step.kind !== 'run') throw new Error('автомат остановился раньше времени');
            step = nextAlign(ctx, step.state, stale);
            expect(step).toMatchObject({ kind: 'run', state: { phase: 'check' }, commands: [] });
        }
        if (step.kind !== 'run') throw new Error('автомат остановился раньше времени');

        // повторы кончились: замеру верим, это зазор над фреймом
        const target = 178 + 178 + ALIGN_ADVANCE_OVERSHOOT;
        expect(nextAlign(ctx, step.state, stale)).toMatchObject({
            kind: 'run',
            state: { phase: 'approach', scroll: target, probed: false },
            commands: [{ kind: 'scroll', to: target }],
        });
    });

    it('зазор над фреймом ровно в запомненный верх — карточка ещё в начале: повторный замер', () => {
        const ctx = contextOf(CALIBRATION);
        // до команд фрейм был ниже и виден целиком: с прежним замером этот не совпадает
        const step = startAlign(ctx, { cutTop: 0, visible: 600, frameHeight: 600 });
        if (step.kind !== 'run') throw new Error('первый шаг обязан просить команды');
        const unscrolled = {
            cutTop: 0,
            visible: 919 - CALIBRATION.offset,
            frameHeight: 919 + ALIGN_CHECK_MARGIN,
        };

        expect(nextAlign(ctx, step.state, unscrolled)).toMatchObject({
            kind: 'run',
            state: { phase: 'check', retries: 1 },
            commands: [],
        });
    });

    it('подводка от калибровки не сошлась — проба, калибровка опровергнута', () => {
        const ctx = contextOf(CALIBRATION);
        const drifting = { cutTop: 5, visible: 919, frameHeight: 919 + ALIGN_CHECK_MARGIN };
        let step: AlignStep = {
            kind: 'run',
            state: approachState({
                scroll: 495,
                frameHeight: 919 + ALIGN_CHECK_MARGIN,
                probed: false,
            }),
            commands: [],
        };
        while (step.kind === 'run' && step.state.phase === 'approach') {
            step = nextAlign(ctx, step.state, drifting);
        }

        expect(step).toMatchObject({
            kind: 'run',
            state: { phase: 'probe', probed: true, refuted: true },
            commands: [{ kind: 'resize', height: BASE + ALIGN_PROBE_EXTRA }, PROBE_JUMP],
        });
    });
});

describe('кнопка «Развернуть на весь экран»', () => {
    const expand = contextOf(CALIBRATION, 'expand');

    it('менеджер прокрутил карточку к вкладкам: одна прокрутка, высоту фрейма не трогаем', () => {
        const card = fakeCard({ frame: 919 });
        const { step, commands } = drive(expand, card);

        expect(commands).toEqual([{ kind: 'scroll', to: 178 }]);
        expect(step).toEqual({ kind: 'done', height: 919, calibration: CALIBRATION, commands: [] });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('фрейм уже у шапки приложения — команд нет вовсе', () => {
        const card = fakeCard({ frame: 919, scroll: 178 });
        const { step, commands } = drive(expand, card);

        expect(commands).toEqual([]);
        expect(step).toEqual({ kind: 'done', height: 919, calibration: CALIBRATION, commands: [] });
    });

    it('запомненное положение не сошлось (шапка карточки другая): строгая проверка, как на входе', () => {
        const card = fakeCard({ offset: 214, frame: 919 });
        const { step, commands } = drive(expand, card);

        expect(commands).not.toContainEqual(PROBE_JUMP);
        // запас высоты появляется только теперь: калибровка уже не годится
        expect(resizesOf(commands)).toEqual([
            { kind: 'resize', height: 919 + ALIGN_CHECK_MARGIN },
            { kind: 'resize', height: 919 },
        ]);
        expect(step).toMatchObject({ kind: 'done', calibration: { offset: 214 } });
        expect(card).toMatchObject({ scroll: 214, frame: 919 });
    });

    it('видимая область стала ниже: строгая проверка находит её без пробы', () => {
        const card = fakeCard({ viewport: 885, frame: 919 });
        const { step, commands } = drive(expand, card);

        expect(commands).not.toContainEqual(PROBE_JUMP);
        expect(step).toMatchObject({
            kind: 'done',
            height: 885,
            calibration: { offset: 178, browserUi: OUTER - 885 },
        });
        expect(card).toMatchObject({ scroll: 178, frame: 885 });
    });

    it('положение после прокрутки то же, что до неё: сначала повторный замер', () => {
        const current = { cutTop: 0, visible: 741, frameHeight: 919 };
        const step = startAlign(expand, current);
        if (step.kind !== 'run') throw new Error('первый шаг обязан просить команды');

        expect(nextAlign(expand, step.state, current)).toMatchObject({
            kind: 'run',
            state: { phase: 'place', retries: 1 },
            commands: [],
        });
    });

    it('окно успели изменить: высота ставится вместе с прокруткой', () => {
        const card = fakeCard({ frame: 700 });
        const { commands } = drive(expand, card);

        expect(commands).toEqual([
            { kind: 'resize', height: 919 },
            { kind: 'scroll', to: 178 },
        ]);
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('калибровки нет — проба', () => {
        const card = fakeCard({ frame: 910 });
        const step = startAlign(contextOf(null, 'expand'), currentOf(card));

        expect(step).toMatchObject({ kind: 'run', state: { phase: 'probe' } });
    });
});

describe('проба', () => {
    it('калибровки нет: проба находит верх фрейма и видимую область', () => {
        const card = fakeCard();
        const { step, commands } = drive(contextOf(), card);

        expect(step).toEqual({
            kind: 'done',
            height: 919,
            calibration: CALIBRATION,
            commands: [],
        });
        expect(commands).toEqual([
            { kind: 'resize', height: BASE + ALIGN_PROBE_EXTRA },
            PROBE_JUMP,
            { kind: 'scroll', to: 178 },
            { kind: 'resize', height: 919 },
            { kind: 'scroll', to: 178 },
        ]);
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('перелёт: верх фрейма ещё срезан — прокрутка отступает на срез', () => {
        const step = nextAlign(
            contextOf(),
            approachState({ scroll: 200 }),
            { cutTop: 22, visible: 919, frameHeight: BASE + ALIGN_PROBE_EXTRA },
        );

        expect(step).toMatchObject({
            kind: 'run',
            state: { phase: 'approach', scroll: 178, steps: 2 },
            commands: [{ kind: 'scroll', to: 178 }],
        });
    });

    it('недолёт: над фреймом видна карточка — вперёд на зазор и чуть дальше, до среза', () => {
        const step = nextAlign(
            contextOf(),
            approachState({ scroll: 158 }),
            { cutTop: 0, visible: 899, frameHeight: BASE + ALIGN_PROBE_EXTRA },
        );

        const target = 158 + 20 + ALIGN_ADVANCE_OVERSHOOT;
        expect(step).toMatchObject({
            kind: 'run',
            state: { phase: 'approach', scroll: target, steps: 2 },
            commands: [{ kind: 'scroll', to: target }],
        });
    });

    it('зажатая прокрутка: карточка не дошла до пробы, расчёт перелетел и поправился', () => {
        // документ карточки короткий: дальше 388 он не прокручивается
        const card = fakeCard({ viewport: 1500, below: 0 });
        const { step, commands } = drive(contextOf(), card);

        expect(scrollsOf(commands)).toEqual([
            PROBE_JUMP,
            { kind: 'scroll', to: 290 },
            { kind: 'scroll', to: 178 },
            { kind: 'scroll', to: 178 },
        ]);
        expect(step).toEqual({
            kind: 'done',
            height: 1500,
            calibration: { offset: 178, browserUi: OUTER - 1500, dpr: 1 },
            commands: [],
        });
        expect(card).toMatchObject({ scroll: 178, frame: 1500 });
    });

    it('зажатая прокрутка упёрлась дважды: тот же замер перемеряется, затем расчёт идёт дальше', () => {
        // документ ещё короче: дальше 288 не прокручивается, первая поправка тоже упирается
        const card = fakeCard({ viewport: 1600, below: 0 });
        const { step, commands } = drive(contextOf(), card);

        expect(scrollsOf(commands)).toEqual([
            PROBE_JUMP,
            { kind: 'scroll', to: 390 },
            { kind: 'scroll', to: 280 },
            { kind: 'scroll', to: 178 },
            { kind: 'scroll', to: 178 },
        ]);
        expect(step).toMatchObject({ kind: 'done', height: 1600, calibration: { offset: 178 } });
    });

    it('замер после прокрутки тот же, что до неё: сначала повторный замер, прокрутка не меняется', () => {
        const before = { cutTop: 322, visible: 919, frameHeight: BASE + ALIGN_PROBE_EXTRA };
        const state = approachState({ before });

        expect(nextAlign(contextOf(), state, before)).toEqual({
            kind: 'run',
            state: { ...state, retries: 1 },
            commands: [],
        });
        // родитель показал прокрутку: верх фрейма у экрана
        expect(
            nextAlign(contextOf(), { ...state, retries: 1 }, { ...before, cutTop: 0 }),
        ).toMatchObject({ kind: 'run', state: { phase: 'confirm', scroll: 178 } });
    });

    it('низкое окно: фрейм остаётся на полу высоты, калибровка честная', () => {
        const card = fakeCard({ viewport: 480 });
        const { step } = drive({ ...contextOf(), outerHeight: 601, baseHeight: 560 }, card);

        expect(step).toEqual({
            kind: 'done',
            height: SMALL_FRAME_MIN_HEIGHT,
            calibration: CALIBRATION,
            commands: [],
        });
        expect(card).toMatchObject({ scroll: 178, frame: SMALL_FRAME_MIN_HEIGHT });
    });

    it('дробные пиксели (масштаб страницы): высота округляется вниз, допуски держат', () => {
        const card = fakeCard({ offset: 177.6, viewport: 918.7 });
        const { step } = drive(contextOf(), card);

        expect(step).toMatchObject({ kind: 'done', height: 918, calibration: { offset: 178 } });
    });
});

describe('сбои', () => {
    it('замера нет — сбой на любом шаге', () => {
        const ctx = contextOf();
        const step = startAlign(ctx, currentOf(fakeCard()));
        if (step.kind !== 'run') throw new Error('первый шаг обязан просить команды');

        expect(nextAlign(ctx, step.state, null)).toEqual({ kind: 'fail', reason: 'no-measure' });
        expect(nextAlign(ctx, approachState(), null)).toEqual({ kind: 'fail', reason: 'no-measure' });
    });

    it('верх фрейма не ушёл за экран даже при пробе — сбой после повторных замеров', () => {
        // шапка карточки выше пробной прокрутки
        const card = fakeCard({ offset: 640 });
        const { step } = drive(contextOf(), card);

        expect(step).toEqual({ kind: 'fail', reason: 'probe-no-cut' });
    });

    it('фрейм не принял высоту — сбой после повторных замеров', () => {
        const ctx = contextOf();
        const ignored = { cutTop: 0, visible: 600, frameHeight: 600 };
        let step = startAlign(ctx, ignored);
        for (let turn = 0; step.kind === 'run' && turn <= ALIGN_MAX_RETRIES; turn += 1) {
            step = nextAlign(ctx, step.state, ignored);
        }

        expect(step).toEqual({ kind: 'fail', reason: 'resize-ignored' });
    });

    it('предел шагов: прокрутка не сходится — после четвёртой подводки сбой', () => {
        const ctx = contextOf();
        const drifting = { cutTop: 5, visible: 919, frameHeight: BASE + ALIGN_PROBE_EXTRA };
        let step: AlignStep = { kind: 'run', state: approachState({ scroll: 495 }), commands: [] };
        const scrolls = new Set<number>();
        while (step.kind === 'run') {
            scrolls.add(step.state.scroll);
            step = nextAlign(ctx, step.state, drifting);
        }

        expect([...scrolls]).toEqual([495, 490, 485, 480]);
        expect(scrolls.size).toBe(ALIGN_MAX_STEPS);
        expect(step).toEqual({ kind: 'fail', reason: 'steps-limit' });
    });

    it('расчёт увёл прокрутку выше начала документа — сбой', () => {
        const step = nextAlign(
            contextOf(),
            approachState({ scroll: 100 }),
            { cutTop: 322, visible: 919, frameHeight: BASE + ALIGN_PROBE_EXTRA },
        );

        expect(step).toEqual({ kind: 'fail', reason: 'offset-out-of-range' });
    });

    it('у верха экрана видно больше, чем показала проба, — замерам не верим', () => {
        const step = nextAlign(
            contextOf(),
            approachState({ viewport: 880 }),
            { cutTop: 0, visible: 919, frameHeight: BASE + ALIGN_PROBE_EXTRA },
        );

        expect(step).toEqual({ kind: 'fail', reason: 'viewport-changed' });
    });

    it('фрейм целиком помещается на экране — высоту видимой области не узнать', () => {
        const step = nextAlign(
            contextOf(),
            approachState({ viewport: null }),
            { cutTop: 0, visible: BASE + ALIGN_PROBE_EXTRA, frameHeight: BASE + ALIGN_PROBE_EXTRA },
        );

        expect(step).toEqual({ kind: 'fail', reason: 'viewport-unknown' });
    });

    it('итоговая высота выставлена, замер не сходится — сбой после повторных замеров', () => {
        const ctx = contextOf();
        let step: AlignStep = {
            kind: 'run',
            state: approachState({ phase: 'confirm', frameHeight: 919, steps: 0 }),
            commands: [],
        };
        const cut = { cutTop: 14, visible: 905, frameHeight: 919 };
        while (step.kind === 'run') step = nextAlign(ctx, step.state, cut);

        expect(step).toEqual({ kind: 'fail', reason: 'confirm-mismatch' });
    });
});

describe('откат', () => {
    const parked: AlignTrace = { moved: true, refuted: false, atProbe: true, settle: 'stable' };

    it('после выполненной прокрутки итог прошлого замера больше не действует', () => {
        const before: AlignTrace = { moved: false, refuted: false, atProbe: false, settle: 'stable' };

        expect(traceAfterScroll(before, 'probe')).toEqual({
            moved: true,
            refuted: false,
            atProbe: true,
            settle: null,
        });
        // следующая прокрутка уже не пробная: карточка у фрейма
        expect(traceAfterScroll(parked, 'approach')).toMatchObject({ atProbe: false, settle: null });
        expect(ALIGN_TRACE_START).toEqual({ moved: false, refuted: false, atProbe: false, settle: null });
    });

    it.each([
        ['замер устойчив', 'stable'],
        ['наблюдатель молчит', 'silent'],
        ['вышло время', 'timeout'],
        ['замера после пробы ещё не было', null],
    ] as const)('карточка на пробной прокрутке, %s — её возвращаем наверх', (_title, settle) => {
        expect(isParkedAtProbe({ ...parked, settle })).toBe(true);
        expect(rollbackCommands(contextOf(), { ...parked, settle })).toEqual([
            { kind: 'resize', height: BASE },
            { kind: 'scroll', to: 0 },
        ]);
    });

    it('замеры есть, но расходятся — карточку ведёт менеджер: только высота', () => {
        const dragged: AlignTrace = { ...parked, settle: 'unstable' };

        expect(isParkedAtProbe(dragged)).toBe(false);
        expect(rollbackCommands(contextOf(), dragged)).toEqual([{ kind: 'resize', height: BASE }]);
    });

    it('последняя прокрутка не пробная — карточка у фрейма, наверх её не уводим', () => {
        const near: AlignTrace = { ...parked, atProbe: false, settle: 'silent' };

        expect(isParkedAtProbe(near)).toBe(false);
        expect(rollbackCommands(contextOf(), near)).toEqual([{ kind: 'resize', height: BASE }]);
    });

    it('калибровка не опровергнута — высота по ней', () => {
        expect(rollbackCommands(contextOf(CALIBRATION), ALIGN_TRACE_START)).toEqual([
            { kind: 'resize', height: 919 },
        ]);
    });

    it('замеры разошлись с калибровкой — высота по прежнему правилу', () => {
        expect(rollbackCommands(contextOf(CALIBRATION), { ...parked, refuted: true })).toEqual([
            { kind: 'resize', height: BASE },
            { kind: 'scroll', to: 0 },
        ]);
    });
});
