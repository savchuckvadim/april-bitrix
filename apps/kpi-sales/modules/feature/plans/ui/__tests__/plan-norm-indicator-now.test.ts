import {
    createElement,
    isValidElement,
    type ReactElement,
    type ReactNode,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { PLAN_NORMS_NOW_TEXT } from '../../lib/plan-norms-now.texts';
import type { PlanNormIndicatorNow as View } from '../../lib/plan-norms-now.util';
import type { PlanNorm } from '../../model/plans-by-day.types';
import { PlanNormFutureLine } from '../by-day/PlanNormFutureLine';
import { PlanNormIndicatorNow } from '../by-day/PlanNormIndicatorNow';
import { PlanNormSameForAllHint } from '../by-day/PlanNormSameForAllHint';

/*
 * Показатель в основном списке норм: при общей норме без исключений —
 * ровно одна строка; исключения — под подписью «Исключения»; общей нет —
 * личные и «Без нормы»; будущая версия — короткой строкой. Разметка —
 * через react-dom/server, нажатия — обработчиками из дерева элементов
 * (компонент без хуков).
 */

const T = PLAN_NORMS_NOW_TEXT;
const NAMES: Record<number, string> = { 25: 'Елена Буслаева', 31: 'Аида Асанова' };

const norm = (patch: Partial<PlanNorm>): PlanNorm => ({
    id: 'id',
    userId: null,
    code: 'presentations_done',
    periodUnit: 'month',
    value: 30,
    validFrom: '2000-01-01',
    status: 'active',
    createdBy: null,
    createdAt: null,
    ...patch,
});

const COMMON = norm({
    id: 'common',
    periodUnit: 'day',
    value: 2,
    validFrom: '2026-12-17',
});

const view = (patch: Partial<View>): View => ({
    code: 'presentations_done',
    common: null,
    personal: [],
    withoutNorm: [],
    future: [],
    suggestion: null,
    ...patch,
});

const props = (patch: Partial<View>, allowCommon = true) => ({
    view: view(patch),
    name: 'Презентации',
    employeeName: (userId: number | null) =>
        userId === null ? 'Все сотрудники' : (NAMES[userId] ?? `№${userId}`),
    allowCommon,
    canApplyCommon: allowCommon,
    busy: false,
    onApplyCommon: vi.fn(),
    onDelete: vi.fn(),
});

const render = (patch: Partial<View>, allowCommon = true): string =>
    renderToStaticMarkup(
        createElement(PlanNormIndicatorNow, props(patch, allowCommon)),
    );

const elementsOf = (node: ReactNode): ReactElement[] => {
    if (Array.isArray(node)) return node.flatMap(elementsOf);
    if (!isValidElement(node)) return [];
    const { children } = node.props as { children?: ReactNode };
    return [node, ...elementsOf(children)];
};

const liCount = (html: string): number => html.split('<li').length - 1;

describe('показатель — что действует сейчас', () => {
    it('общая «2 в день» без исключений — ровно одна строка, без «Исключения»', () => {
        const html = render({ common: COMMON });

        expect(liCount(html)).toBe(1);
        expect(html).toContain('Все сотрудники');
        expect(html).toContain('2 в день');
        expect(html).toContain('с 17.12.2026');
        expect(html).not.toContain(T.exceptions);
        expect(html).not.toContain('30 в месяц');
    });

    it('исключения — под подписью «Исключения», с именем и своей нормой', () => {
        const html = render({
            common: COMMON,
            personal: [norm({ id: 'own', userId: 31, validFrom: '2026-12-17' })],
        });

        expect(html).toContain(T.exceptions);
        expect(html).toContain('Аида Асанова');
        expect(liCount(html)).toBe(2);
    });

    it('общей нет — действующие личные и «Без нормы»', () => {
        const html = render({
            personal: [norm({ id: 'own', userId: 25 })],
            withoutNorm: [31],
        });

        expect(html).toContain('Елена Буслаева');
        expect(html).toContain('30 в месяц');
        expect(html).toContain('всегда');
        expect(html).toContain('Без нормы: Аида Асанова');
        expect(html).not.toContain(T.exceptions);
    });

    it('будущая версия — «С 01.01.2027 будет 3 в день — для всех»; удалить — общую только с правом', () => {
        const future = norm({
            id: 'f',
            periodUnit: 'day',
            value: 3,
            validFrom: '2027-01-01',
            status: 'future',
        });

        const allowed = render({ common: COMMON, future: [future] });
        expect(allowed).toContain('С 01.01.2027 будет 3 в день — для всех');
        expect(allowed).toContain(T.deleteFuture);

        const denied = render({ common: COMMON, future: [future] }, false);
        expect(denied).not.toContain(T.deleteFuture);
    });

    it('«Одна норма для всех» — только с правом; нажатие открывает форму показателя', () => {
        expect(render({ common: COMMON }, false)).not.toContain(T.applyCommon);

        const current = props({ common: COMMON });
        const button = elementsOf(PlanNormIndicatorNow(current)).find(
            element =>
                (element.props as { children?: ReactNode }).children ===
                T.applyCommon,
        );
        (button?.props as { onClick?: () => void }).onClick?.();
        expect(current.onApplyCommon).toHaveBeenCalledWith('presentations_done');
    });

    it('прежний сервер (без «что действует сейчас») — кнопки «Одна норма для всех» нет, даже с правом', () => {
        const html = renderToStaticMarkup(
            createElement(PlanNormIndicatorNow, {
                ...props({ common: COMMON }),
                canApplyCommon: false,
            }),
        );

        expect(html).not.toContain(T.applyCommon);
    });

    it('у всех одна личная норма — подсказка «сделать одной нормой» открывает форму с этим значением и сроком', () => {
        const suggestion = { count: 5, value: 30, unit: 'month' as const };
        const html = render({ suggestion });
        expect(html).toContain(T.sameForAll(5, '30 в месяц'));
        expect(html).toContain('У всех 5 сотрудников 30 в месяц');
        expect(render({ suggestion }, false)).not.toContain(
            T.sameForAllAction,
        );

        const current = props({ suggestion });
        const hint = elementsOf(PlanNormIndicatorNow(current)).find(
            element => element.type === PlanNormSameForAllHint,
        );
        const button = elementsOf(
            PlanNormSameForAllHint(
                hint?.props as Parameters<typeof PlanNormSameForAllHint>[0],
            ),
        ).find(
            element =>
                (element.props as { children?: ReactNode }).children ===
                T.sameForAllAction,
        );
        (button?.props as { onClick?: () => void }).onClick?.();
        expect(current.onApplyCommon).toHaveBeenCalledWith(
            'presentations_done',
            { value: 30, unit: 'month' },
        );
    });

    it('«Удалить» у будущей версии удаляет её', () => {
        const onDelete = vi.fn();
        const tree = PlanNormFutureLine({
            norm: norm({ id: 'f', status: 'future', validFrom: '2027-01-01' }),
            who: 'для всех',
            canDelete: true,
            busy: false,
            onDelete,
        });
        const button = elementsOf(tree).find(
            element =>
                (element.props as { children?: ReactNode }).children ===
                T.deleteFuture,
        );
        (button?.props as { onClick?: () => void }).onClick?.();
        expect(onDelete).toHaveBeenCalledWith('f');
    });
});
