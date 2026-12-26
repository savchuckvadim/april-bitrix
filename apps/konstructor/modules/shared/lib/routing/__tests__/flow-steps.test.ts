import { describe, expect, it } from 'vitest';
import { findCurrentFlowRoute, findFlowNeighbours, isAtRoute, resolveFlowSteps } from '../flow-steps.util';
import type { FlowSurface } from '../flow-surface';
import { publicFlowSurface } from '@/modules/public-app/lib/public-flow';
import { FLOW_STEPS, ROUTE_KONSTRUCTOR } from '../routes';

const PUBLIC_SURFACE: FlowSurface = {
    basePath: '/p/token',
    steps: FLOW_STEPS.filter(step => step.route !== ROUTE_KONSTRUCTOR.DOCUMENT),
    hasStartScreen: false,
};

describe('адрес на экране маршрута', () => {
    it('учитывает префикс поверхности и не путает похожие адреса', () => {
        expect(isAtRoute('/requisites', ROUTE_KONSTRUCTOR.REQUISITES)).toBe(true);
        expect(isAtRoute('/p/token/requisites', ROUTE_KONSTRUCTOR.REQUISITES, PUBLIC_SURFACE)).toBe(true);
        expect(isAtRoute('/p/token/requisites', ROUTE_KONSTRUCTOR.REQUISITES)).toBe(false);
        expect(isAtRoute('/requisites-old', ROUTE_KONSTRUCTOR.REQUISITES)).toBe(false);
        expect(isAtRoute('/prices', ROUTE_KONSTRUCTOR.REQUISITES)).toBe(false);
    });
});

describe('соседи шага', () => {
    it('у первого шага нет предыдущего, но «Назад» ведёт на старт', () => {
        const params = findFlowNeighbours('/params');
        expect(params.prev).toBeNull();
        expect(params.next?.route).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        expect(params.canGoBack).toBe(true);
    });

    it('у средних шагов есть оба соседа', () => {
        const prices = findFlowNeighbours('/prices');
        expect(prices.prev?.route).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        expect(prices.next?.route).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
    });

    it('у шага «Документ» (хаб и страницы документов) следующего нет', () => {
        for (const pathname of ['/document', '/document/contract']) {
            const document = findFlowNeighbours(pathname);
            expect(document.prev?.route).toBe(ROUTE_KONSTRUCTOR.PRICES);
            expect(document.next).toBeNull();
            expect(document.canGoBack).toBe(true);
        }
    });

    it('вне шагов соседей нет, «Назад» зависит от стартового экрана', () => {
        expect(findFlowNeighbours('/requisites')).toEqual({ prev: null, next: null, canGoBack: true });
        expect(findFlowNeighbours('/requisites', PUBLIC_SURFACE)).toEqual({
            prev: null,
            next: null,
            canGoBack: false,
        });
    });

    it('публичная версия: с первого шага назад некуда, последний шаг без «Далее»', () => {
        const first = findFlowNeighbours('/p/token/params', PUBLIC_SURFACE);
        expect(first.canGoBack).toBe(false);
        expect(first.next?.route).toBe(ROUTE_KONSTRUCTOR.COMPLECT);

        const last = findFlowNeighbours('/p/token/prices', PUBLIC_SURFACE);
        expect(last.prev?.route).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        expect(last.next).toBeNull();
    });
});

describe('flow steps', () => {
    it('страница документа принадлежит шагу «Документ»', () => {
        expect(findCurrentFlowRoute('/document/offer')).toBe(
            ROUTE_KONSTRUCTOR.DOCUMENT,
        );
        expect(findCurrentFlowRoute('/documents')).toBeNull();
        expect(findCurrentFlowRoute('/start')).toBeNull();
    });

    it('форма счёта — продолжение шага «Документ», журнал счетов шагом не считается', () => {
        expect(findCurrentFlowRoute('/invoices/new')).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(findCurrentFlowRoute('/invoices')).toBeNull();
        const steps = resolveFlowSteps('/invoices/new', true);
        expect(steps.map(step => step.state)).toEqual(['done', 'done', 'done', 'current']);
        expect(steps.every(step => !step.disabled)).toBe(true);
        const document = findFlowNeighbours('/invoices/new');
        expect(document.prev?.route).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(document.next).toBeNull();
    });

    it('у публичной версии формы счёта нет: шаг «Документ» вырезан вместе с ней', () => {
        const surface = publicFlowSurface('token');
        expect(findCurrentFlowRoute('/p/token/invoices/new', surface)).toBeNull();
        expect(findCurrentFlowRoute('/p/token/prices', surface)).toBe(ROUTE_KONSTRUCTOR.PRICES);
    });

    it('до текущего — пройдены, после — впереди', () => {
        const steps = resolveFlowSteps('/prices', true);
        expect(steps.map(step => step.state)).toEqual([
            'done',
            'done',
            'current',
            'upcoming',
        ]);
        expect(steps.every(step => !step.disabled)).toBe(true);
    });

    it('закрытый поверхностью шаг недоступен и со сборкой: документам нужна сделка', () => {
        const steps = resolveFlowSteps('/prices', true, undefined, [ROUTE_KONSTRUCTOR.DOCUMENT]);
        expect(steps.map(step => Boolean(step.disabled))).toEqual([false, false, false, true]);
    });

    it('без главного товара открыт только шаг «Параметры»', () => {
        const steps = resolveFlowSteps('/params', false);
        expect(steps.map(step => Boolean(step.disabled))).toEqual([
            false,
            true,
            true,
            true,
        ]);
    });
});
