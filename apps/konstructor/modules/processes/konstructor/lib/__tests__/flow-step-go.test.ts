import { describe, expect, it, vi } from 'vitest';
import { ROUTE_KONSTRUCTOR, type FlowRoute } from '@/modules/shared/lib/routing';
import { goToFlowStep, type GoToFlowStepInput } from '../flow-step-go.util';

const input = (patch: Partial<GoToFlowStepInput> = {}): GoToFlowStepInput => ({
    route: ROUTE_KONSTRUCTOR.PRICES,
    busy: false,
    locked: [],
    runNext: () => Promise.resolve(true),
    navigate: vi.fn<(route: FlowRoute) => void>(),
    ...patch,
});

describe('переход по клику в степпере', () => {
    it('открытый шаг без условий поверхности — переход', async () => {
        const step = input();
        expect(await goToFlowStep(step)).toBe(true);
        expect(step.navigate).toHaveBeenCalledWith(ROUTE_KONSTRUCTOR.PRICES);
    });

    it('экран занят (счёт выставляется) — никуда, и поверхность не спрашивается', async () => {
        const onStep = vi.fn(() => true);
        const step = input({ busy: true, onStep });
        expect(await goToFlowStep(step)).toBe(false);
        expect(onStep).not.toHaveBeenCalled();
        expect(step.navigate).not.toHaveBeenCalled();
    });

    it('закрытый шаг — никуда', async () => {
        const step = input({ route: ROUTE_KONSTRUCTOR.DOCUMENT, locked: [ROUTE_KONSTRUCTOR.DOCUMENT] });
        expect(await goToFlowStep(step)).toBe(false);
        expect(step.navigate).not.toHaveBeenCalled();
    });

    it('поверхность вернула false (параметры не применились) — остаёмся', async () => {
        const step = input({
            route: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE,
            onStep: (_route, screen) => screen.runNext(),
            runNext: () => Promise.resolve(false),
        });
        expect(await goToFlowStep(step)).toBe(false);
        expect(step.navigate).not.toHaveBeenCalled();
    });

    it('поверхность сделала своё и не возражает (void или true) — переход', async () => {
        const save = vi.fn();
        const voidStep = input({ onStep: () => save() });
        expect(await goToFlowStep(voidStep)).toBe(true);
        expect(save).toHaveBeenCalledOnce();
        const applied = input({ onStep: (_route, screen) => screen.runNext() });
        expect(await goToFlowStep(applied)).toBe(true);
    });
});
