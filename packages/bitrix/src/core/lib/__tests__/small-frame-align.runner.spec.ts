import { describe, expect, it } from 'vitest';
import {
    ALIGN_TIMEOUT_MS,
    runAlign,
    type AlignDeps,
} from '../small-frame-align.runner';
import {
    ALIGN_PROBE_SCROLL,
    type AlignCommand,
    type AlignContext,
    type FrameMeasure,
    type SmallFrameCalibration,
} from '../small-frame-align.util';
import { BROWSER_UI_PX } from '../small-frame.util';
import { applyCommand, fakeCard, measureCard, type FakeCard } from './fake-card';

const OUTER = 1040;
const BASE = OUTER - BROWSER_UI_PX;
const CALIBRATION: SmallFrameCalibration = { offset: 178, browserUi: 121, dpr: 1 };

const contextOf = (calibration: SmallFrameCalibration | null = null): AlignContext => ({
    outerHeight: OUTER,
    baseHeight: BASE,
    dpr: 1,
    calibration,
});

/** Действия на модели карточки: команды пишутся в журнал, время идёт только в паузах. */
const harness = (card: FakeCard, overrides: Partial<AlignDeps> = {}) => {
    const commands: AlignCommand[] = [];
    let clock = 0;
    const run = (command: AlignCommand): boolean => {
        commands.push(command);
        applyCommand(card, command);
        return true;
    };
    const deps: AlignDeps = {
        resize: async height => run({ kind: 'resize', height }),
        scroll: async to => run({ kind: 'scroll', to }),
        measure: async () => measureCard(card),
        pause: async ms => {
            clock += ms;
        },
        now: () => clock,
        ...overrides,
    };
    return { deps, commands };
};

describe('прогон выравнивания', () => {
    it('калибровка из кэша верна: карточка у шапки приложения, пробы нет', async () => {
        const card = fakeCard();
        const { deps, commands } = harness(card);

        const outcome = await runAlign(contextOf(CALIBRATION), deps);

        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(commands).not.toContainEqual({ kind: 'scroll', to: ALIGN_PROBE_SCROLL });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('калибровки нет: проба, затем карточка у шапки приложения и высота по видимой области', async () => {
        const card = fakeCard();
        const { deps } = harness(card);

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });

    it('родитель применяет прокрутку с опозданием: замер ждёт, пока два подряд совпадут', async () => {
        const card = fakeCard();
        // первые замеры после каждой прокрутки показывают карточку «в пути»
        let lag = 0;
        const { deps } = harness(card, {
            scroll: async to => {
                lag = 2;
                applyCommand(card, { kind: 'scroll', to });
                return true;
            },
            measure: async () => {
                const measure = measureCard(card);
                if (lag === 0 || !measure) return measure;
                lag -= 1;
                return { ...measure, cutTop: measure.cutTop + 40 * (lag + 1) };
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: true, height: 919, calibration: CALIBRATION });
        expect(card).toMatchObject({ scroll: 178, frame: 919 });
    });
});

describe('сбой и откат', () => {
    it('наблюдатель молчит: карточку не прокручиваем, высота по прежнему правилу', async () => {
        const card = fakeCard({ scroll: 60 });
        const { deps, commands } = harness(card, { measure: async () => null });

        const outcome = await runAlign(contextOf(CALIBRATION), deps);

        expect(outcome).toEqual({ ok: false, reason: 'no-measure' });
        expect(commands.filter(command => command.kind === 'scroll')).toEqual([]);
        expect(card.frame).toBe(BASE);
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

    it('замеры пропали посреди прогона: прежняя высота, карточка возвращается наверх', async () => {
        const card = fakeCard();
        let measures = 0;
        const { deps, commands } = harness(card, {
            measure: async () => {
                measures += 1;
                return measures > 1 ? null : measureCard(card);
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'no-measure' });
        expect(commands.slice(-2)).toEqual([
            { kind: 'resize', height: BASE },
            { kind: 'scroll', to: 0 },
        ]);
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });

    it('замеры не сходятся (карточку крутят): откат', async () => {
        const card = fakeCard();
        let drift = 0;
        const { deps } = harness(card, {
            measure: async (): Promise<FrameMeasure | null> => {
                drift += 7;
                const measure = measureCard(card);
                return measure ? { ...measure, visible: measure.visible - (drift % 50) } : null;
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'no-measure' });
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });

    it('верх фрейма не ушёл за экран даже при пробе: откат, калибровки нет', async () => {
        const card = fakeCard({ offset: 640 });
        const { deps, commands } = harness(card);

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'probe-no-cut' });
        expect(commands.slice(-2)).toEqual([
            { kind: 'resize', height: BASE },
            { kind: 'scroll', to: 0 },
        ]);
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });

    it('Битрикс не выставил высоту (фрейм скрыт): откат без прокрутки', async () => {
        const card = fakeCard();
        const { deps, commands } = harness(card, { resize: async () => false });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'command-failed' });
        expect(commands).toEqual([]);
        expect(card.scroll).toBe(0);
    });

    it('Битрикс отклонил прокрутку: откат', async () => {
        const card = fakeCard();
        const { deps } = harness(card, {
            scroll: async () => {
                throw new Error('Wrong scroll number');
            },
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'command-failed' });
    });

    it('вышло время: откат к прежней высоте и верху карточки', async () => {
        const card = fakeCard();
        let clock = 0;
        const { deps } = harness(card, {
            // родитель отвечает на каждую команду по секунде с лишним
            pause: async ms => {
                clock += ms + ALIGN_TIMEOUT_MS / 3;
            },
            now: () => clock,
        });

        const outcome = await runAlign(contextOf(), deps);

        expect(outcome).toEqual({ ok: false, reason: 'timeout' });
        expect(card).toMatchObject({ scroll: 0, frame: BASE });
    });
});
