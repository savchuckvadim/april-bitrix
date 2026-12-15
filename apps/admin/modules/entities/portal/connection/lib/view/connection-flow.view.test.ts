import { describe, expect, it } from 'vitest';
import { CONNECTION_STEP_CODES, type ConnectionFlow } from '../../model';
import {
    connectionProgress,
    fallbackSteps,
    initialOpenCodes,
    isNotFoundError,
    resolveConnectionFlow,
    stepAnchorId,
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
    steps: [
        { code: 'webhook', title: 'Вебхук', status: 'done', summary: 'работает', hint: '' },
        { code: 'app_keys', title: 'Ключи', status: 'todo', summary: 'нет', hint: 'внесите' },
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
        expect(stepStatusView(null)).toEqual({ label: 'Нет данных', tone: 'muted' });
        expect(stepStatusView('skipped')).toEqual({ label: 'Нет данных', tone: 'muted' });
        expect(stepStatusView('toString')).toEqual({ label: 'Нет данных', tone: 'muted' });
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
        expect(resolveConnectionFlow({ data: flow, error: null, isLoading: false })).toEqual({
            state: 'ready',
            steps: flow.steps,
        });
    });

    it('пустой ответ — шаги по умолчанию', () => {
        const vm = resolveConnectionFlow({ data: { steps: [] }, error: null, isLoading: false });
        expect(vm.state).toBe('ready');
        expect(vm.steps.map(s => s.code)).toEqual([...CONNECTION_STEP_CODES]);
    });

    it('загрузка — шагов пока нет', () => {
        expect(resolveConnectionFlow({ data: undefined, error: null, isLoading: true })).toEqual({
            state: 'loading',
            steps: [],
        });
    });

    it('404 — сервер не обновлён, шаги по умолчанию', () => {
        const vm = resolveConnectionFlow({
            data: undefined,
            error: { response: { status: 404 } },
            isLoading: false,
        });
        expect(vm.state).toBe('outdated');
        expect(vm.steps).toEqual(fallbackSteps());
    });

    it('другая ошибка — failed, шаги по умолчанию', () => {
        const vm = resolveConnectionFlow({
            data: undefined,
            error: { response: { status: 500 } },
            isLoading: false,
        });
        expect(vm.state).toBe('failed');
        expect(vm.steps).toHaveLength(CONNECTION_STEP_CODES.length);
    });
});

describe('fallbackSteps', () => {
    it('все шаги по порядку, без статуса, с названием', () => {
        const steps = fallbackSteps();
        expect(steps.map(s => s.code)).toEqual([...CONNECTION_STEP_CODES]);
        expect(steps.every(s => s.status === null && s.title.length > 0)).toBe(true);
    });
});

describe('connectionProgress', () => {
    it('считает готовые из всех', () => {
        expect(
            connectionProgress([step({}), step({ status: 'warn' }), step({ status: 'todo' })]),
        ).toEqual({ done: 1, total: 3 });
    });

    it('без статусов — null', () => {
        expect(connectionProgress(fallbackSteps())).toBeNull();
    });
});

describe('initialOpenCodes', () => {
    it('раскрывает первый несделанный шаг', () => {
        expect(
            initialOpenCodes([
                step({ code: 'webhook' }),
                step({ code: 'app_keys', status: 'blocked' }),
                step({ code: 'install', status: 'todo' }),
            ]),
        ).toEqual(['app_keys']);
    });

    it('всё готово или статусов нет — ничего', () => {
        expect(initialOpenCodes([step({})])).toEqual([]);
        expect(initialOpenCodes(fallbackSteps())).toEqual([]);
    });
});

describe('stepHintText', () => {
    it('добавляет «Что сделать:»', () => {
        expect(stepHintText('внесите ключи')).toBe('Что сделать: внесите ключи');
    });

    it('не дублирует префикс и пропускает пустое', () => {
        expect(stepHintText('Что сделать: ничего')).toBe('Что сделать: ничего');
        expect(stepHintText('  ')).toBeNull();
    });
});

describe('stepAnchorId', () => {
    it('id карточки по коду шага', () => {
        expect(stepAnchorId('app_keys')).toBe('connection-step-app_keys');
    });
});
