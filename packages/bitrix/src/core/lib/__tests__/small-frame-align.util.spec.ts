import { describe, expect, it } from 'vitest';
import {
    ALIGN_CHECK_MARGIN,
    ALIGN_MAX_RETRIES,
    ALIGN_MAX_STEPS,
    ALIGN_PROBE_EXTRA,
    ALIGN_PROBE_SCROLL,
    frameHeightForViewport,
    frameMeasureOf,
    isAlignedTo,
    isCalibrationFor,
    isSameMeasure,
    nextAlign,
    offsetFromCut,
    parseSmallFrameCalibration,
    rollbackCommands,
    smallFrameCalibrationKey,
    smallFrameTargetHeight,
    startAlign,
    viewportFromMeasure,
    type AlignCommand,
    type AlignContext,
    type AlignState,
    type AlignStep,
    type SmallFrameCalibration,
} from '../small-frame-align.util';
import { BROWSER_UI_PX, SMALL_FRAME_MIN_HEIGHT } from '../small-frame.util';
import { applyCommand, fakeCard, measureCard, type FakeCard } from './fake-card';

const OUTER = 1040;
const BASE = OUTER - BROWSER_UI_PX;

const contextOf = (calibration: SmallFrameCalibration | null = null): AlignContext => ({
    outerHeight: OUTER,
    baseHeight: BASE,
    dpr: 1,
    calibration,
});

/** Прогон автомата на модели карточки: команды применяются сразу, замер честный. */
const drive = (
    ctx: AlignContext,
    card: FakeCard,
): { step: AlignStep; commands: AlignCommand[] } => {
    const commands: AlignCommand[] = [];
    let step = startAlign(ctx);
    for (let turn = 0; step.kind === 'run' && turn < 30; turn += 1) {
        for (const command of step.commands) {
            applyCommand(card, command);
            commands.push(command);
        }
        step = nextAlign(ctx, step.state, measureCard(card));
    }
    return { step, commands };
};

const approachState = (state: Partial<AlignState> = {}): AlignState => ({
    phase: 'approach',
    scroll: 178,
    frameHeight: BASE + ALIGN_PROBE_EXTRA,
    viewport: 919,
    steps: 1,
    retries: 0,
    before: null,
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
    const CALIBRATION: SmallFrameCalibration = { offset: 178, browserUi: 121, dpr: 1 };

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
        const sizes = { outerHeight: OUTER, availHeight: OUTER, dpr: 1 };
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
            }),
        ).toBe(BASE);
        expect(
            smallFrameTargetHeight({
                outerHeight: 0,
                availHeight: 1000,
                dpr: 1,
                calibration: CALIBRATION,
            }),
        ).toBe(1000 - BROWSER_UI_PX);
    });
});

describe('выравнивание по калибровке из кэша', () => {
    const CALIBRATION: SmallFrameCalibration = { offset: 178, browserUi: 121, dpr: 1 };

    it('калибровка верна: одна прокрутка в запомненный верх, пробы нет', () => {
        const card = fakeCard();
        const { step, commands } = drive(contextOf(CALIBRATION), card);

        expect(step).toEqual({ kind: 'done', height: 919, calibration: CALIBRATION });
        expect(commands).toEqual([
            { kind: 'resize', height: 919 + ALIGN_CHECK_MARGIN },
            { kind: 'scroll', to: 178 },
            { kind: 'resize', height: 919 },
            { kind: 'scroll', to: 178 },
        ]);
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('видимая область стала ниже (появилась панель закладок): проба и новая калибровка', () => {
        const card = fakeCard({ viewport: 885 });
        const { step, commands } = drive(contextOf(CALIBRATION), card);

        expect(step).toEqual({
            kind: 'done',
            height: 885,
            calibration: { offset: 178, browserUi: OUTER - 885, dpr: 1 },
        });
        expect(commands).toContainEqual({ kind: 'scroll', to: ALIGN_PROBE_SCROLL });
        expect(card).toMatchObject({ scroll: 178, frame: 885 });
    });

    it('видимая область стала выше (панель закладок скрыли): проба и новая калибровка', () => {
        const card = fakeCard({ viewport: 953 });
        const { step } = drive(contextOf(CALIBRATION), card);

        expect(step).toMatchObject({ kind: 'done', height: 953 });
        expect(card).toMatchObject({ scroll: 178, frame: 953 });
    });

    it('шапка карточки стала выше (верх фрейма сместился): проба находит новый верх', () => {
        const card = fakeCard({ offset: 214 });
        const { step } = drive(contextOf(CALIBRATION), card);

        expect(step).toMatchObject({
            kind: 'done',
            calibration: { offset: 214, browserUi: 121 },
        });
        expect(card).toMatchObject({ scroll: 214, frame: 919 });
    });

    it('калибровка снята при другом масштабе — сразу проба', () => {
        const step = startAlign({ ...contextOf(CALIBRATION), dpr: 1.25 });

        expect(step).toMatchObject({ kind: 'run', state: { phase: 'probe' } });
    });

    it('проверка не сошлась — сначала повторный замер, в пробу только после повторов', () => {
        const ctx = contextOf(CALIBRATION);
        let step = startAlign(ctx);
        const stale = { cutTop: 0, visible: 741, frameHeight: 919 + ALIGN_CHECK_MARGIN };
        for (let retry = 0; retry < ALIGN_MAX_RETRIES; retry += 1) {
            if (step.kind !== 'run') throw new Error('автомат остановился раньше времени');
            step = nextAlign(ctx, step.state, stale);
            expect(step).toMatchObject({ kind: 'run', state: { phase: 'check' }, commands: [] });
        }
        if (step.kind !== 'run') throw new Error('автомат остановился раньше времени');

        expect(nextAlign(ctx, step.state, stale)).toMatchObject({
            kind: 'run',
            state: { phase: 'probe' },
        });
    });
});

describe('проба', () => {
    it('калибровки нет: проба находит верх фрейма и видимую область', () => {
        const card = fakeCard();
        const { step, commands } = drive(contextOf(), card);

        expect(step).toEqual({
            kind: 'done',
            height: 919,
            calibration: { offset: 178, browserUi: 121, dpr: 1 },
        });
        expect(commands).toEqual([
            { kind: 'resize', height: BASE + ALIGN_PROBE_EXTRA },
            { kind: 'scroll', to: ALIGN_PROBE_SCROLL },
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

    it('недолёт: над фреймом видна карточка — прокрутка уходит вперёд на зазор', () => {
        const step = nextAlign(
            contextOf(),
            approachState({ scroll: 158 }),
            { cutTop: 0, visible: 899, frameHeight: BASE + ALIGN_PROBE_EXTRA },
        );

        expect(step).toMatchObject({
            kind: 'run',
            state: { phase: 'approach', scroll: 178, steps: 2 },
            commands: [{ kind: 'scroll', to: 178 }],
        });
    });

    it('зажатая прокрутка: карточка не дошла до пробы, расчёт перелетел и поправился', () => {
        // документ карточки короткий: дальше 388 он не прокручивается
        const card = fakeCard({ viewport: 1500, below: 0 });
        const { step, commands } = drive(contextOf(), card);

        expect(commands.filter(command => command.kind === 'scroll')).toEqual([
            { kind: 'scroll', to: ALIGN_PROBE_SCROLL },
            { kind: 'scroll', to: 290 },
            { kind: 'scroll', to: 178 },
            { kind: 'scroll', to: 178 },
        ]);
        expect(step).toEqual({
            kind: 'done',
            height: 1500,
            calibration: { offset: 178, browserUi: OUTER - 1500, dpr: 1 },
        });
        expect(card).toMatchObject({ scroll: 178, frame: 1500 });
    });

    it('зажатая прокрутка упёрлась дважды: тот же замер перемеряется, затем расчёт идёт дальше', () => {
        // документ ещё короче: дальше 288 не прокручивается, первая поправка тоже упирается
        const card = fakeCard({ viewport: 1600, below: 0 });
        const { step, commands } = drive(contextOf(), card);

        expect(commands.filter(command => command.kind === 'scroll')).toEqual([
            { kind: 'scroll', to: ALIGN_PROBE_SCROLL },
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
            calibration: { offset: 178, browserUi: 121, dpr: 1 },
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
        const step = startAlign(ctx);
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
        let step = startAlign(ctx);
        const ignored = { cutTop: 0, visible: 600, frameHeight: 600 };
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
            state: {
                phase: 'confirm',
                scroll: 178,
                frameHeight: 919,
                viewport: 919,
                steps: 0,
                retries: 0,
                before: null,
            },
            commands: [],
        };
        const cut = { cutTop: 14, visible: 905, frameHeight: 919 };
        while (step.kind === 'run') step = nextAlign(ctx, step.state, cut);

        expect(step).toEqual({ kind: 'fail', reason: 'confirm-mismatch' });
    });
});

describe('откат', () => {
    it('карточку прокручивали — прежняя высота и карточка наверх', () => {
        expect(rollbackCommands(contextOf(), true)).toEqual([
            { kind: 'resize', height: BASE },
            { kind: 'scroll', to: 0 },
        ]);
    });

    it('карточку не трогали — только прежняя высота: с прокруткой менеджера не спорим', () => {
        expect(rollbackCommands(contextOf(), false)).toEqual([{ kind: 'resize', height: BASE }]);
    });
});
