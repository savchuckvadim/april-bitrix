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

/**
 * Столько пустых замеров подряд — и наблюдатель считается молчащим (фрейм
 * скрыт, вкладка в фоне): сбой сразу, общий предел времени не ждём.
 */
export const ALIGN_EMPTY_LIMIT = 2;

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
    | {
          ok: false;
          reason: AlignFailure;
          /** Замеры разошлись с калибровкой: её пора стереть. */
          refuted: boolean;
          /** Карточку успели прокрутить: такой сбой менеджер видел. */
          moved: boolean;
      };

const execute = (deps: AlignDeps, command: AlignCommand): Promise<boolean> =>
    command.kind === 'resize' ? deps.resize(command.height) : deps.scroll(command.to);

/**
 * Замер, которому можно верить: после паузы меряем повторно, пока два замера
 * подряд не совпадут. null — не совпали за отведённые попытки, вышло время
 * или наблюдатель молчит (`ALIGN_EMPTY_LIMIT` пустых замеров подряд, считая
 * `empties` пустых до вызова).
 */
const settledMeasure = async (
    deps: AlignDeps,
    deadline: number,
    empties = 0,
): Promise<FrameMeasure | null> => {
    await deps.pause(ALIGN_SETTLE_FIRST_MS);
    let previous = await deps.measure();
    let streak = previous ? 0 : empties + 1;
    for (let sample = 0; sample < ALIGN_SETTLE_SAMPLES; sample += 1) {
        if (streak >= ALIGN_EMPTY_LIMIT || deps.now() > deadline) return null;
        await deps.pause(ALIGN_SETTLE_GAP_MS);
        const next = await deps.measure();
        if (previous && next && isSameMeasure(previous, next)) return next;
        streak = next ? 0 : streak + 1;
        previous = next;
    }
    return null;
};

/**
 * Выравнивание целиком. Любой сбой (нет замеров, вышло время, Битрикс не
 * выполнил команду, автомат сдался) заканчивается откатом высоты. Прокрутку
 * откат возвращает наверх в одном случае: карточка стоит на пробной
 * прокрутке и замер после неё устойчив. Замеры не сходятся — карточку, скорее
 * всего, крутит сам менеджер, и с его прокруткой откат не спорит.
 */
export const runAlign = async (ctx: AlignContext, deps: AlignDeps): Promise<AlignOutcome> => {
    const deadline = deps.now() + ALIGN_TIMEOUT_MS;
    /** Что прогон успел сделать с карточкой: от этого зависят откат и учёт сбоя. */
    const trace = { moved: false, refuted: false, atProbe: false, stable: false };

    const rollback = async (reason: AlignFailure): Promise<AlignOutcome> => {
        const commands = rollbackCommands(ctx, {
            refuted: trace.refuted,
            parked: trace.atProbe && trace.stable,
        });
        for (const command of commands) {
            try {
                await execute(deps, command);
            } catch {
                // откат доводим до конца: высота и прокрутка возвращаются независимо
            }
        }
        return { ok: false, reason, refuted: trace.refuted, moved: trace.moved };
    };

    /** Фрейм ещё без высоты: ставим её по прежнему правилу и меряем снова. */
    const firstFit = async (): Promise<FrameMeasure | null> =>
        (await deps.resize(ctx.baseHeight)) ? settledMeasure(deps, deadline, 1) : null;

    try {
        // наблюдатель молчит и после первой подгонки (скрытый фрейм, фоновая
        // вкладка) — карточку не прокручиваем вовсе
        const current = (await deps.measure()) ?? (await firstFit());
        if (!current) return await rollback('no-measure');

        let step = startAlign(ctx, current);
        while (step.kind === 'run') {
            trace.refuted = step.state.refuted;
            for (const command of step.commands) {
                if (deps.now() > deadline) return await rollback('timeout');
                if (command.kind === 'scroll') {
                    trace.moved = true;
                    trace.atProbe = step.state.phase === 'probe';
                    trace.stable = false;
                }
                if (!(await execute(deps, command))) return await rollback('command-failed');
            }
            const measure = await settledMeasure(deps, deadline);
            trace.stable = measure !== null;
            if (deps.now() > deadline) return await rollback('timeout');
            step = nextAlign(ctx, step.state, measure);
        }
        if (step.kind === 'fail') return await rollback(step.reason);
        // положение уже проверено замером: остаётся снять запас высоты
        for (const command of step.commands) {
            try {
                await execute(deps, command);
            } catch {
                // не получилось — высоту довыставит наблюдатель
            }
        }
        return { ok: true, height: step.height, calibration: step.calibration };
    } catch {
        return rollback('command-failed');
    }
};
