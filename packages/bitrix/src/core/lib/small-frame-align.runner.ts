/**
 * Прогон выравнивания: ведёт автомат из `small-frame-align.util.ts` через
 * переданные действия. Сам ни к окну, ни к Битриксу не обращается — что такое
 * «выставить высоту», «прокрутить карточку» и «замерить», решает вызывающий
 * (`small-frame-session.ts`), а тесты подставляют модель карточки.
 */
import {
    ALIGN_TRACE_START,
    isSameMeasure,
    nextAlign,
    rollbackCommands,
    startAlign,
    traceAfterScroll,
    type AlignCommand,
    type AlignContext,
    type AlignFailure,
    type FrameMeasure,
    type SettleVerdict,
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

/** Замер после команд и чем он закончился. */
interface Settled {
    measure: FrameMeasure | null;
    verdict: SettleVerdict;
}

const execute = (deps: AlignDeps, command: AlignCommand): Promise<boolean> =>
    command.kind === 'resize' ? deps.resize(command.height) : deps.scroll(command.to);

/**
 * Замер, которому можно верить: после паузы меряем повторно, пока два замера
 * подряд не совпадут (`stable`). Иначе замера нет: наблюдатель молчит
 * (`silent` — `ALIGN_EMPTY_LIMIT` пустых замеров подряд, считая `empties`
 * пустых до вызова), вышло время (`timeout`) или замеры так и не сошлись
 * (`unstable`).
 */
const settledMeasure = async (
    deps: AlignDeps,
    deadline: number,
    empties = 0,
): Promise<Settled> => {
    await deps.pause(ALIGN_SETTLE_FIRST_MS);
    let previous = await deps.measure();
    let streak = previous ? 0 : empties + 1;
    for (let sample = 0; sample < ALIGN_SETTLE_SAMPLES; sample += 1) {
        if (streak >= ALIGN_EMPTY_LIMIT) return { measure: null, verdict: 'silent' };
        if (deps.now() > deadline) return { measure: null, verdict: 'timeout' };
        await deps.pause(ALIGN_SETTLE_GAP_MS);
        const next = await deps.measure();
        if (previous && next && isSameMeasure(previous, next)) {
            return { measure: next, verdict: 'stable' };
        }
        streak = next ? 0 : streak + 1;
        previous = next;
    }
    return { measure: null, verdict: streak > 0 ? 'silent' : 'unstable' };
};

/**
 * Выравнивание целиком. Любой сбой (нет замеров, вышло время, Битрикс не
 * выполнил команду, автомат сдался) заканчивается откатом высоты. Прокрутку
 * откат возвращает наверх только с пробной прокрутки, куда карточку увели мы
 * (`isParkedAtProbe`); если замеры при этом расходятся, карточку ведёт сам
 * менеджер, и с его прокруткой откат не спорит.
 */
export const runAlign = async (ctx: AlignContext, deps: AlignDeps): Promise<AlignOutcome> => {
    const deadline = deps.now() + ALIGN_TIMEOUT_MS;
    let trace = ALIGN_TRACE_START;

    const rollback = async (reason: AlignFailure): Promise<AlignOutcome> => {
        for (const command of rollbackCommands(ctx, trace)) {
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
        (await deps.resize(ctx.baseHeight))
            ? (await settledMeasure(deps, deadline, 1)).measure
            : null;

    try {
        // наблюдатель молчит и после первой подгонки (скрытый фрейм, фоновая
        // вкладка) — карточку не прокручиваем вовсе
        const current = (await deps.measure()) ?? (await firstFit());
        if (!current) return await rollback('no-measure');

        let step = startAlign(ctx, current);
        while (step.kind === 'run') {
            trace = { ...trace, refuted: step.state.refuted };
            for (const command of step.commands) {
                if (deps.now() > deadline) return await rollback('timeout');
                if (!(await execute(deps, command))) return await rollback('command-failed');
                // карточка сдвинулась только теперь: отказ команды её не трогал
                if (command.kind === 'scroll') trace = traceAfterScroll(trace, step.state.phase);
            }
            const settled = await settledMeasure(deps, deadline);
            trace = { ...trace, settle: settled.verdict };
            if (settled.verdict === 'timeout') return await rollback('timeout');
            // замер удачный — решает автомат, даже если время вышло на этом же
            // замере: готовый итог не выбрасываем
            step = nextAlign(ctx, step.state, settled.measure);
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
