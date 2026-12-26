/**
 * Прогон выравнивания: ведёт автомат из `small-frame-align.util.ts` через
 * переданные действия. Сам ни к окну, ни к Битриксу не обращается — что такое
 * «выставить высоту», «прокрутить карточку» и «замерить», решает вызывающий
 * (`small-frame-session.ts`), а тесты подставляют модель карточки.
 */
import {
    isSameMeasure,
    nextAlign,
    rollbackCommands,
    startAlign,
    type AlignCommand,
    type AlignContext,
    type AlignFailure,
    type FrameMeasure,
    type SmallFrameCalibration,
} from './small-frame-align.util';

/** Общий предел времени на выравнивание: дальше откат к прежнему правилу. */
export const ALIGN_TIMEOUT_MS = 4000;

/** Пауза перед первым замером после команды: родитель применяет её не сразу. */
export const ALIGN_SETTLE_FIRST_MS = 50;

/** Пауза между повторными замерами. */
export const ALIGN_SETTLE_GAP_MS = 50;

/**
 * Сколько повторных замеров ждём совпадения двух подряд: хватает и на плавную
 * прокрутку карточки (около 0,6 с на команду).
 */
export const ALIGN_SETTLE_SAMPLES = 12;

export interface AlignDeps {
    /** Выставить высоту фрейма; false — Битрикс не выполнил. */
    resize(height: number): Promise<boolean>;
    /** Прокрутить документ карточки; false — Битрикс не выполнил. */
    scroll(to: number): Promise<boolean>;
    /** Свежий замер; null — наблюдатель не дал записи. */
    measure(): Promise<FrameMeasure | null>;
    pause(ms: number): Promise<void>;
    now(): number;
}

export type AlignOutcome =
    | { ok: true; height: number; calibration: SmallFrameCalibration }
    | { ok: false; reason: AlignFailure };

const execute = (deps: AlignDeps, command: AlignCommand): Promise<boolean> =>
    command.kind === 'resize' ? deps.resize(command.height) : deps.scroll(command.to);

/**
 * Замер, которому можно верить: после паузы меряем повторно, пока два замера
 * подряд не совпадут. Не совпали за отведённые попытки или вышло время — null.
 */
const settledMeasure = async (
    deps: AlignDeps,
    deadline: number,
): Promise<FrameMeasure | null> => {
    await deps.pause(ALIGN_SETTLE_FIRST_MS);
    let previous = await deps.measure();
    for (let sample = 0; sample < ALIGN_SETTLE_SAMPLES; sample += 1) {
        if (deps.now() > deadline) return null;
        await deps.pause(ALIGN_SETTLE_GAP_MS);
        const next = await deps.measure();
        if (previous && next && isSameMeasure(previous, next)) return next;
        previous = next;
    }
    return null;
};

/**
 * Выравнивание целиком. Любой сбой (нет замеров, вышло время, Битрикс не
 * выполнил команду, автомат сдался) заканчивается откатом: прежняя высота, а
 * карточка возвращается наверх, если её уже успели прокрутить.
 */
export const runAlign = async (ctx: AlignContext, deps: AlignDeps): Promise<AlignOutcome> => {
    const deadline = deps.now() + ALIGN_TIMEOUT_MS;
    let scrolled = false;

    const rollback = async (reason: AlignFailure): Promise<AlignOutcome> => {
        for (const command of rollbackCommands(ctx, scrolled)) {
            try {
                await execute(deps, command);
            } catch {
                // откат доводим до конца: высота и прокрутка возвращаются независимо
            }
        }
        return { ok: false, reason };
    };

    /** Фрейм ещё без высоты: ставим её по прежнему правилу и меряем снова. */
    const firstFit = async (): Promise<FrameMeasure | null> =>
        (await deps.resize(ctx.baseHeight)) ? settledMeasure(deps, deadline) : null;

    try {
        // наблюдатель молчит и после первой подгонки (скрытый фрейм, фоновая
        // вкладка) — карточку не прокручиваем вовсе
        const ready = (await deps.measure()) ?? (await firstFit());
        if (!ready) return await rollback('no-measure');

        let step = startAlign(ctx);
        while (step.kind === 'run') {
            for (const command of step.commands) {
                if (deps.now() > deadline) return await rollback('timeout');
                if (command.kind === 'scroll') scrolled = true;
                if (!(await execute(deps, command))) return await rollback('command-failed');
            }
            const measure = await settledMeasure(deps, deadline);
            if (deps.now() > deadline) return await rollback('timeout');
            step = nextAlign(ctx, step.state, measure);
        }
        if (step.kind === 'fail') return await rollback(step.reason);
        return { ok: true, height: step.height, calibration: step.calibration };
    } catch {
        return rollback('command-failed');
    }
};
