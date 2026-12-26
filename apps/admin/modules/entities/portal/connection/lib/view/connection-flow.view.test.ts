import { describe, expect, it } from 'vitest';
import { CONNECTION_STEP_CODES, type ConnectionFlow } from '../../model';
import {
    connectionProgress,
    fallbackSteps,
    isNotFoundError,
    isWaitingStep,
    resolveConnectionFlow,
    stepHintText,
    stepStatusView,
    type ConnectionStepView,
} from './connection-flow.view';

const step = (patch: Partial<ConnectionStepView>): ConnectionStepView => ({
    code: 'webhook',
    title: 'Вебхук',
    status: 'done',
    summary: '',
    hint: '',
    ...patch,
});

const flow: ConnectionFlow = {
    portalId: 42,
    domain: 'client.bitrix24.ru',
    client: { id: 7, name: 'ООО Клиент' },
    origin: 'manual',
    approval: 'not_required',
    steps: [
        {
            code: 'webhook',
            title: 'Вебхук',
            status: 'done',
            summary: 'работает',
            hint: '',
        },
        {
            code: 'app_keys',
            title: 'Ключи',
            status: 'todo',
            summary: 'нет',
            hint: 'внесите',
        },
    ],
};

describe('stepStatusView', () => {
    it.each([
        ['done', 'Готово', 'success'],
        ['todo', 'Нужно сделать', 'info'],
        ['warn', 'Внимание', 'warning'],
        ['blocked', 'Недоступно', 'muted'],
    ] as const)('%s → «%s», %s', (status, label, tone) => {
        expect(stepStatusView(status)).toEqual({ label, tone });
    });

    it('нет статуса или незнакомый — «Нет данных»', () => {
        const unknown = { label: 'Нет данных', tone: 'muted' };
        expect(stepStatusView(null)).toEqual(unknown);
        expect(stepStatusView('skipped')).toEqual(unknown);
        expect(stepStatusView('toString')).toEqual(unknown);
    });
});

describe('шаг, где ждём клиента', () => {
    it('своя подпись вместо «Внимание», цвет тот же', () => {
        expect(stepStatusView('warn', true)).toEqual({
            label: 'Ждём подтверждения',
            tone: 'warning',
        });
    });

    it('сделанный уже ничего не ждёт', () => {
        expect(isWaitingStep({ status: 'warn', waiting: true })).toBe(true);
        expect(isWaitingStep({ status: 'done', waiting: true })).toBe(false);
        expect(stepStatusView('done', true).label).toBe('Готово');
    });

    it('старый сервер поле не присылает — не ждём', () => {
        expect(isWaitingStep({ status: 'warn' })).toBe(false);
        expect(isWaitingStep({ status: 'warn', waiting: false })).toBe(false);
    });
});

describe('isNotFoundError', () => {
    it('404 из axios и из клиента пакета', () => {
        expect(isNotFoundError({ response: { status: 404 } })).toBe(true);
        expect(isNotFoundError({ status: 404 })).toBe(true);
    });

    it('другие ошибки — нет', () => {
        expect(isNotFoundError({ response: { status: 500 } })).toBe(false);
        expect(isNotFoundError(new Error('сеть'))).toBe(false);
        expect(isNotFoundError(null)).toBe(false);
    });
});

describe('resolveConnectionFlow', () => {
    it('есть ответ — шаги сервера', () => {
        expect(
            resolveConnectionFlow({
                data: flow,
                error: null,
                isLoading: false,
            }),
        ).toEqual({ state: 'ready', steps: flow.steps });
    });

    it('ответ есть, повторный запрос упал — остаются прежние шаги', () => {
        expect(
            resolveConnectionFlow({
                data: flow,
                error: { response: { status: 500 } },
                isLoading: false,
            }).state,
        ).toBe('ready');
    });

    it('пустой список шагов — шаги по умолчанию', () => {
        const vm = resolveConnectionFlow({
            data: { ...flow, steps: [] },
            error: null,
            isLoading: false,
        });
        expect(vm.state).toBe('ready');
        expect(vm.steps.map(s => s.code)).toEqual([...CONNECTION_STEP_CODES]);
    });

    it('загрузка — шагов пока нет', () => {
        expect(
            resolveConnectionFlow({
                data: undefined,
                error: null,
                isLoading: true,
            }),
        ).toEqual({ state: 'loading', steps: [] });
    });

    it('404 — портала нет, шагов нет', () => {
        expect(
            resolveConnectionFlow({
                data: undefined,
                error: { response: { status: 404 } },
                isLoading: false,
            }),
        ).toEqual({ state: 'not_found', steps: [] });
    });

    it('другая ошибка — шаги по умолчанию без статусов', () => {
        expect(
            resolveConnectionFlow({
                data: undefined,
                error: { response: { status: 500 } },
                isLoading: false,
            }),
        ).toEqual({ state: 'failed', steps: fallbackSteps() });
    });
});

describe('fallbackSteps', () => {
    it('все шаги по порядку, без статуса, с названием', () => {
        const steps = fallbackSteps();
        expect(steps.map(s => s.code)).toEqual([...CONNECTION_STEP_CODES]);
        expect(
            steps.every(s => s.status === null && s.title.length > 0),
        ).toBe(true);
    });
});

describe('connectionProgress', () => {
    it('считает готовые из всех', () => {
        expect(
            connectionProgress([
                step({}),
                step({ status: 'warn' }),
                step({ status: 'todo' }),
            ]),
        ).toEqual({ done: 1, total: 3 });
    });

    it('шаг по желанию не в счёт, как на доске подключений', () => {
        expect(
            connectionProgress([
                step({}),
                step({ code: 'employees', status: 'done' }),
                step({ code: 'widgets', status: 'todo' }),
            ]),
        ).toEqual({ done: 1, total: 2 });
    });

    it('без статусов — null', () => {
        expect(connectionProgress(fallbackSteps())).toBeNull();
        expect(connectionProgress([])).toBeNull();
    });
});

describe('stepHintText', () => {
    it('добавляет «Что сделать:»', () => {
        expect(stepHintText('внесите ключи')).toBe(
            'Что сделать: внесите ключи',
        );
    });

    it('не дублирует префикс и пропускает пустое', () => {
        expect(stepHintText('Что сделать: ничего')).toBe(
            'Что сделать: ничего',
        );
        expect(stepHintText('  ')).toBeNull();
    });
});
