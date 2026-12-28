import { describe, expect, it } from 'vitest';
import {
    ALIGN_EMPTY_LIMIT,
    ALIGN_TIMEOUT_MS,
    runAlign,
    type AlignDeps,
} from '../small-frame-align.runner';
import {
    ALIGN_PROBE_SCROLL,
    type AlignCommand,
    type AlignContext,
    type AlignMode,
    type FrameMeasure,
    type SmallFrameCalibration,
} from '../small-frame-align.util';
import { BROWSER_UI_PX } from '../small-frame.util';
import { applyCommand, fakeCard, measureCard, type FakeCard } from './fake-card';

const OUTER = 1040;
const BASE = OUTER - BROWSER_UI_PX;
const CALIBRATION: SmallFrameCalibration = { offset: 178, browserUi: 121, dpr: 1 };
const PROBE_JUMP: AlignCommand = { kind: 'scroll', to: ALIGN_PROBE_SCROLL };
const TO_TOP: AlignCommand = { kind: 'scroll', to: 0 };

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

/** Чем тест искажает честную модель карточки. */
interface Tweaks {
    /** Перед прокруткой: тест запоминает, что было до неё. */
    beforeScroll?: (to: number) => void;
    /** Что наблюдатель отдаёт вместо честного замера. */
    measure?: (honest: FrameMeasure | null) => FrameMeasure | null;
    /** Замена действий целиком (отказ Битрикса, свои часы). */
    deps?: Partial<AlignDeps>;
}

/** Действия на модели карточки: команды пишутся в журнал, время идёт только в паузах. */
const harness = (card: FakeCard, tweaks: Tweaks = {}) => {
    const commands: AlignCommand[] = [];
    let clock = 0;
    let measures = 0;
    const run = (command: AlignCommand): boolean => {
        commands.push(command);
        applyCommand(card, command);
        return true;
    };
    const deps: AlignDeps = {
        resize: async height => run({ kind: 'resize', height }),
        scroll: async to => {
            tweaks.beforeScroll?.(to);
            return run({ kind: 'scroll', to });
        },
        measure: async () => {
            measures += 1;
            const honest = measureCard(card);
            return tweaks.measure ? tweaks.measure(honest) : honest;
        },
        pause: async ms => {
            clock += ms;
        },
        now: () => clock,
        ...tweaks.deps,
    };
    return { deps, commands, measureCount: () => measures, elapsed: () => clock };
};

const scrollsOf = (commands: AlignCommand[]): AlignCommand[] =>
    commands.filter(command => command.kind === 'scroll');

describe('прогон выравнивания', () => {
    it('калибровка из кэша верна: карточка у шапки приложения, пробы нет', async () => {
        const card = fakeCard();
        const { deps, commands } = harness(card);

        const outcome = await runAlign(contextOf(CALIBRATION), deps);

        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(commands).not.toContainEqual(PROBE_JUMP);
        // запас высоты проверки снят последней командой
        expect(commands.at(-1)).toEqual({ kind: 'resize', height: 919 });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('калибровки нет: проба, затем карточка у шапки приложения и высота по видимой области', async () => {
        const card = fakeCard();
        const { deps } = harness(card);

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it.each([
        ['на 30', 30],
        ['на 150', 150],
        ['на 600', 600],
    ])(
        'видимая область стала выше %s: фрейм наращивается на месте, прыжка к 500 нет',
        async (_title, growth) => {
            const viewport = 919 + growth;
            const card = fakeCard({ viewport, below: 0 });
            const { deps, commands } = harness(card);

            const outcome = await runAlign(contextOf(CALIBRATION), deps);

            expect(outcome).toEqual({
                ok: true,
                height: viewport,
                calibration: { offset: 178, browserUi: OUTER - viewport, dpr: 1 },
            });
            expect(commands).not.toContainEqual(PROBE_JUMP);
            expect(card).toMatchObject({ scroll: 178, frame: viewport });
        },
    );

    it.each([
        ['выше', 214],
        ['ниже', 150],
    ])(
        'у другой сделки шапка карточки %s: подводка от замера проверки, прыжка к 500 нет',
        async (_title, offset) => {
            const card = fakeCard({ offset });
            const { deps, commands } = harness(card);

            const outcome = await runAlign(contextOf(CALIBRATION), deps);

            expect(outcome).toMatchObject({ ok: true, calibration: { offset, browserUi: 121 } });
            expect(commands).not.toContainEqual(PROBE_JUMP);
            expect(card).toMatchObject({ scroll: offset, frame: 919 });
        },
    );

    it('кнопка при годной калибровке: одна прокрутка, фрейм выше не делается', async () => {
        const card = fakeCard({ frame: 919 });
        const { deps, commands } = harness(card);

        const outcome = await runAlign(contextOf(CALIBRATION, 'expand'), deps);

        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(commands).toEqual([{ kind: 'scroll', to: 178 }]);
    });

    it('родитель применяет прокрутку с опозданием: замер ждёт, пока два подряд совпадут', async () => {
        const card = fakeCard();
        // первые замеры после каждой прокрутки показывают карточку «в пути»
        let lag = 0;
        const { deps } = harness(card, {
            beforeScroll: () => {
                lag = 2;
            },
            measure: honest => {
                if (lag === 0 || !honest) return honest;
                lag -= 1;
                return { ...honest, cutTop: honest.cutTop + 40 * (lag + 1) };
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it.each([
        ['без калибровки', null, [PROBE_JUMP, { kind: 'scroll', to: 178 }, { kind: 'scroll', to: 178 }]],
        ['с калибровкой', CALIBRATION, [{ kind: 'scroll', to: 178 }]],
    ])(
        'два одинаковых устаревших замера подряд после прокрутки (%s): в команду они не превращаются',
        async (_title, calibration, scrolls) => {
            const card = fakeCard();
            // после каждой прокрутки два замера подряд показывают положение до неё
            let staleLeft = 0;
            let scrollBefore = 0;
            const { deps, commands } = harness(card, {
                beforeScroll: () => {
                    staleLeft = 2;
                    scrollBefore = card.scroll;
                },
                measure: honest => {
                    if (staleLeft === 0) return honest;
                    staleLeft -= 1;
                    return measureCard({ ...card, scroll: scrollBefore });
                },
            });

            const outcome = await runAlign(contextOf(calibration), deps);

            expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
            expect(card).toMatchObject({ scroll: 178, frame: 919 });
            // прокрутки те же, что без опоздания
            expect(scrollsOf(commands)).toEqual(scrolls);
        },
    );
});

describe('полоска карточки над приложением', () => {
    const GAP = 20;
    const withGap = (
        calibration: SmallFrameCalibration | null = null,
        mode: AlignMode = 'entry',
    ): AlignContext => ({ ...contextOf(calibration, mode), topGap: GAP });

    it.each([
        ['калибровка из кэша', CALIBRATION],
        ['первый вход, с пробой', null],
    ])(
        '%s: над приложением видна полоска, его низ на экране, калибровка хранит точное положение',
        async (_title, calibration) => {
            const card = fakeCard();
            const { deps, commands } = harness(card);

            const outcome = await runAlign(withGap(calibration), deps);

            expect(outcome).toEqual({ ok: true, height: 899, calibration: CALIBRATION });
            expect(card).toMatchObject({ scroll: 158, frame: 899 });
            // фрейм виден целиком: верх не срезан, низ за экран не уходит
            expect(measureCard(card)).toEqual({ cutTop: 0, visible: 899, frameHeight: 899 });
            expect(commands.slice(-2)).toEqual([
                { kind: 'scroll', to: 158 },
                { kind: 'resize', height: 899 },
            ]);
        },
    );

    it.each([
        ['выше', 214],
        ['ниже', 150],
    ])('у другой сделки шапка карточки %s: полоска та же', async (_title, offset) => {
        const card = fakeCard({ offset });
        const { deps } = harness(card);

        const outcome = await runAlign(withGap(CALIBRATION), deps);

        expect(outcome).toMatchObject({ ok: true, calibration: { offset, browserUi: 121 } });
        expect(card).toMatchObject({ scroll: offset - GAP, frame: 899 });
    });

    it('под фреймом в карточке ничего нет: прокрутка с полоской всё равно достижима', async () => {
        const card = fakeCard({ below: 0 });
        const { deps } = harness(card);

        await runAlign(withGap(CALIBRATION), deps);

        expect(card).toMatchObject({ scroll: 158, frame: 899 });
    });

    it('кнопка: одна прокрутка, высота фрейма прежняя', async () => {
        const card = fakeCard({ frame: 899 });
        const { deps, commands } = harness(card);

        const outcome = await runAlign(withGap(CALIBRATION, 'expand'), deps);

        expect(outcome).toEqual({ ok: true, height: 899, calibration: CALIBRATION });
        expect(commands).toEqual([{ kind: 'scroll', to: 158 }]);
    });

    it('кнопка при устаревшей калибровке: положение находится заново, с той же полоской', async () => {
        const card = fakeCard({ offset: 260, frame: 899 });
        const { deps } = harness(card);

        const outcome = await runAlign(withGap(CALIBRATION, 'expand'), deps);

        expect(outcome).toMatchObject({ ok: true, calibration: { offset: 260, browserUi: 121 } });
        expect(card).toMatchObject({ scroll: 240, frame: 899 });
    });

    it('сбой с годной калибровкой: высота возвращается с учётом полоски', async () => {
        const card = fakeCard({ scroll: 60 });
        const { deps } = harness(card, { measure: () => null });

        await runAlign(withGap(CALIBRATION), deps);

        expect(card).toMatchObject({ scroll: 60, frame: 899 });
    });
});

describe('сбой и откат', () => {
    it('наблюдатель молчит: два пустых замера подряд — сразу сбой, карточку не прокручиваем', async () => {
        const card = fakeCard({ scroll: 60 });
        const { deps, commands, measureCount, elapsed } = harness(card, { measure: () => null });

        const outcome = await runAlign(contextOf(CALIBRATION), deps);

        expect(outcome).toEqual({ ok: false, reason: 'no-measure', refuted: false, moved: false });
        expect(measureCount()).toBe(ALIGN_EMPTY_LIMIT);
        expect(elapsed()).toBeLessThan(ALIGN_TIMEOUT_MS / 10);
        expect(scrollsOf(commands)).toEqual([]);
        // калибровка не опровергнута: высота остаётся по ней
        expect(card.frame).toBe(919);
        // менеджер прокрутил карточку сам — так и осталась
        expect(card.scroll).toBe(60);
    });

    it('фрейм ещё без высоты: первая подгонка по прежнему правилу, затем выравнивание', async () => {
        const card = fakeCard({ frame: 0 });
        const { deps, commands } = harness(card);

        const outcome = await runAlign(contextOf(), deps);

        expect(commands[0]).toEqual({ kind: 'resize', height: BASE });
        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('наблюдатель замолчал сразу после пробы: два пустых подряд — сбой, карточка возвращается наверх', async () => {
        const card = fakeCard();
        let calls = 0;
        const { deps, commands, measureCount, elapsed } = harness(card, {
            measure: honest => {
                calls += 1;
                return calls > 1 ? null : honest;
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'no-measure', refuted: false, moved: true });
        // замер до команд и два пустых после пробы
        expect(measureCount()).toBe(1 + ALIGN_EMPTY_LIMIT);
        expect(elapsed()).toBeLessThan(ALIGN_TIMEOUT_MS / 10);
        // на пробной прокрутке шапка приложения срезана: там карточку не оставляем
        expect(commands.slice(-2)).toEqual([{ kind: 'resize', height: BASE }, TO_TOP]);
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });

    it('вышло время сразу после пробы: карточка возвращается наверх', async () => {
        const card = fakeCard();
        let clock = 0;
        const { deps, commands } = harness(card, {
            deps: {
                // родитель применяет пробную прокрутку дольше общего предела
                pause: async ms => {
                    clock += ms + ALIGN_TIMEOUT_MS;
                },
                now: () => clock,
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'timeout', refuted: false, moved: true });
        expect(commands.slice(-2)).toEqual([{ kind: 'resize', height: BASE }, TO_TOP]);
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });

    it('после пробы замеры есть, но расходятся (карточку крутит менеджер): возвращается только высота', async () => {
        const card = fakeCard();
        let drift = 0;
        const { deps, commands } = harness(card, {
            measure: honest => {
                drift += 7;
                return honest ? { ...honest, visible: honest.visible - (drift % 50) } : null;
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'no-measure', refuted: false, moved: true });
        expect(commands).not.toContainEqual(TO_TOP);
        expect(card.frame).toBe(BASE);
    });

    it('верх фрейма не ушёл за экран даже при пробе: карточка стоит на 500, откат возвращает её наверх', async () => {
        const card = fakeCard({ offset: 640 });
        const { deps, commands } = harness(card);

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'probe-no-cut', refuted: false, moved: true });
        expect(commands.slice(-2)).toEqual([{ kind: 'resize', height: BASE }, TO_TOP]);
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });

    it('подводка после пробы не сошлась: карточка уже у фрейма, наверх её не уводим', async () => {
        const card = fakeCard();
        // после пробы замеры показывают срез, который не уходит
        let isPastProbe = false;
        const { deps, commands } = harness(card, {
            beforeScroll: to => {
                if (to !== ALIGN_PROBE_SCROLL) isPastProbe = true;
            },
            measure: honest => (isPastProbe && honest ? { ...honest, cutTop: 5 } : honest),
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'steps-limit', refuted: false, moved: true });
        expect(commands).not.toContainEqual(TO_TOP);
        expect(commands.at(-1)).toEqual({ kind: 'resize', height: BASE });
    });

    it('замеры разошлись с калибровкой, и проба не удалась: сбой помечен как опровержение', async () => {
        // шапка карточки ушла ниже пробной прокрутки, и видимая область стала выше
        const card = fakeCard({ offset: 640, viewport: 953, below: 400 });
        const { deps } = harness(card);

        const outcome = await runAlign(contextOf(CALIBRATION), deps);

        expect(outcome).toEqual({ ok: false, reason: 'probe-no-cut', refuted: true, moved: true });
        // калибровка опровергнута: высота по прежнему правилу
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });

    it('Битрикс не выставил высоту (фрейм скрыт): откат без прокрутки, карточку не двигали', async () => {
        const card = fakeCard();
        const { deps, commands } = harness(card, { deps: { resize: async () => false } });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({
            ok: false,
            reason: 'command-failed',
            refuted: false,
            moved: false,
        });
        expect(commands).toEqual([]);
        expect(card.scroll).toBe(0);
    });

    it('Битрикс отклонил прокрутку: карточку не двигали, откат без прокрутки', async () => {
        const card = fakeCard();
        const { deps, commands } = harness(card, {
            deps: {
                scroll: async () => {
                    throw new Error('Wrong scroll number');
                },
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({
            ok: false,
            reason: 'command-failed',
            refuted: false,
            moved: false,
        });
        expect(commands).not.toContainEqual(TO_TOP);
        expect(card.scroll).toBe(0);
    });

    it('Битрикс не выполнил пробную прокрутку (ответил отказом): сбой без движения карточки', async () => {
        const card = fakeCard();
        const { deps, commands } = harness(card, { deps: { scroll: async () => false } });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({
            ok: false,
            reason: 'command-failed',
            refuted: false,
            moved: false,
        });
        expect(commands).not.toContainEqual(TO_TOP);
    });

    it('время вышло на последнем замере, а замер удачный: итог — успех', async () => {
        const card = fakeCard();
        let clock = 0;
        let pauses = 0;
        const { deps } = harness(card, {
            deps: {
                // вторая пауза замера проверки затянулась дольше общего предела
                pause: async ms => {
                    pauses += 1;
                    clock += pauses === 2 ? ALIGN_TIMEOUT_MS + 500 : ms;
                },
                now: () => clock,
            },
        });

        const outcome = await runAlign(contextOf(CALIBRATION), deps);

        expect(clock).toBeGreaterThan(ALIGN_TIMEOUT_MS);
        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('время вышло, а автомату нужны ещё команды: сбой по времени', async () => {
        const card = fakeCard();
        let clock = 0;
        let pauses = 0;
        const { deps } = harness(card, {
            deps: {
                // затянулась вторая пауза замера после пробы: дальше нужна подводка
                pause: async ms => {
                    pauses += 1;
                    clock += pauses === 2 ? ALIGN_TIMEOUT_MS + 500 : ms;
                },
                now: () => clock,
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'timeout', refuted: false, moved: true });
        // замер после пробы устойчив: карточка возвращается наверх
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });

    it('вышло время посреди подводки: возвращается только высота', async () => {
        const card = fakeCard();
        let clock = 0;
        const { deps, commands } = harness(card, {
            deps: {
                // родитель отвечает на каждую команду по секунде с лишним
                pause: async ms => {
                    clock += ms + ALIGN_TIMEOUT_MS / 3;
                },
                now: () => clock,
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'timeout', refuted: false, moved: true });
        expect(commands).not.toContainEqual(TO_TOP);
        expect(card.frame).toBe(BASE);
    });
});
