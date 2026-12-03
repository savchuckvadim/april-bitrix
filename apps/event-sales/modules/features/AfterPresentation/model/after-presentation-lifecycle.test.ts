import { describe, expect, it } from 'vitest';
import { getReloadResetActions } from '@/modules/app/model/listeners/reload-reset';
import {
    afterPresentationActions,
    afterPresentationReducer,
    type AfterPresentationState,
} from './AfterPresentationSlice';

/**
 * Сколько живут ответы отчёта о презентации: столько же, сколько
 * комментарий формы. Их не стирает ни перезагрузка приложения (reload идёт
 * и после КАЖДОГО отработавшего отчёта), ни уход к списку; чистая форма —
 * только у другого события или после отправки. Последовательности
 * экшенов — те, что диспатчат SendThunk, FlowWatch и открытие дела.
 */

type Action = Parameters<typeof afterPresentationReducer>[1];

const run = (state: AfterPresentationState | undefined, ...actions: Action[]) =>
    actions.reduce<AfterPresentationState>(
        (current, action) => afterPresentationReducer(current, action),
        afterPresentationReducer(state, { type: 'test/init' }),
    );

const KEY_A = '42:5::';
const KEY_B = '77:9::';

/** Открыть дело и ответить на пункт. */
const fill = (key: string, value: string): Action[] => [
    afterPresentationActions.bindToEvent({ key }),
    afterPresentationActions.setAnswer({ id: 'op_xvost_offered', value }),
];

/** Перезагрузка приложения: прогон всего каталога reload-reset. */
const reload = (): Action[] => getReloadResetActions();

const sent = (operationId: string) =>
    afterPresentationActions.markSent({ operationId });
const failed = (operationId: string) =>
    afterPresentationActions.markUnsent({ operationId });
const open = (key: string) => afterPresentationActions.bindToEvent({ key });

const offered = (state: AfterPresentationState) =>
    state.checkPresentation.answers.op_xvost_offered;

describe('перезагрузка приложения не трогает отчёт о презентации', () => {
    it('A отправлен, менеджер заполняет B, reload после done A — ответы B целы', () => {
        const filling = run(
            run(undefined, afterPresentationActions.setInitialized({ items: [] })),
            ...fill(KEY_A, 'Проф'),
            sent('op-A'),
            ...fill(KEY_B, 'Базовый'),
        );

        const afterReload = run(filling, ...reload());

        expect(afterReload).toEqual(filling);
        // Состав формы не сбрасывается — повторный init его не перечитывает.
        expect(afterReload.initialized).toBe(true);
        // Тот же ключ после reload — ответы на месте.
        expect(offered(run(afterReload, open(KEY_B)))).toBe('Базовый');
    });

    it('ответы отправленного A после reload в следующий отчёт не всплывают', () => {
        const afterReload = run(
            undefined,
            ...fill(KEY_A, 'Проф'),
            sent('op-A'),
            ...reload(),
        );

        // «Новое событие» того же клиента — ключ тот же.
        expect(offered(run(afterReload, open(KEY_A)))).toBeUndefined();
        expect(offered(run(afterReload, open(KEY_B)))).toBeUndefined();
    });
});

describe('ответы живут столько же, сколько комментарий формы', () => {
    it('проведено не целиком (markSent нет) → к списку → то же дело — ответы на месте', () => {
        const state = run(undefined, ...fill(KEY_A, 'Проф'), open(KEY_A));

        expect(offered(state)).toBe('Проф');
    });

    it('принят → упал → вернулся в то же дело — ответы на месте', () => {
        const state = run(
            undefined,
            ...fill(KEY_A, 'Проф'),
            sent('op-A'),
            failed('op-A'),
            open(KEY_A),
        );

        expect(offered(state)).toBe('Проф');
        expect(state.sentOperationId).toBeNull();
    });

    it('принят → успех → «новое событие» того же клиента — форма чистая', () => {
        const state = run(
            undefined,
            ...fill('new:5::', 'Проф'),
            sent('op-A'),
            open('new:5::'),
        );

        expect(offered(state)).toBeUndefined();
        expect(state.sentOperationId).toBeNull();
    });
});

describe('провал чужой операции не задевает текущий отчёт', () => {
    it('A принят, B заполняется, A упал — состояние B не меняется', () => {
        for (const keyB of [KEY_B, KEY_A]) {
            // Второй проход — B того же клиента и дела (ключ совпадает).
            const filling = run(
                undefined,
                ...fill(KEY_A, 'Проф'),
                sent('op-A'),
                ...fill(keyB, 'Базовый'),
            );

            expect(run(filling, failed('op-A'))).toEqual(filling);
        }
    });

    it('A принят, B отправлен, A упал — ответы B в следующую форму не всплывают', () => {
        for (const keyB of [KEY_B, KEY_A]) {
            const state = run(
                undefined,
                ...fill(KEY_A, 'Проф'),
                sent('op-A'),
                ...fill(keyB, 'Базовый'),
                sent('op-B'),
                failed('op-A'),
            );

            expect(state.sentOperationId).toBe('op-B');
            expect(offered(run(state, open(keyB)))).toBeUndefined();
        }
    });
});
