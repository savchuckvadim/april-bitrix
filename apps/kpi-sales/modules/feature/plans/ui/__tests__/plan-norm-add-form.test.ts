import {
    createElement,
    isValidElement,
    type ReactElement,
    type ReactNode,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
    IconAction,
    MicroSegmented,
    MultiCombobox,
    type IconActionProps,
    type MicroSegmentedProps,
    type MultiComboboxProps,
} from '@workspace/april-ui';
import { normEmployeeOptions } from '../../lib/plan-norm-recipients.util';
import type { PlanNormRecipients } from '../../lib/plans-by-day.consts';
import { PLANS_BY_DAY_TEXT } from '../../lib/plans-by-day.texts';
import { PlanNormAddForm } from '../by-day/PlanNormAddForm';
import { PlanNormRecipientsPicker } from '../by-day/PlanNormRecipientsPicker';
import { PlanNormSelectedEmployees } from '../by-day/PlanNormSelectedEmployees';

/*
 * «Кому» новой нормы: с правом — переключатель «Все сотрудники» /
 * «Выбрать сотрудников», без права — сразу выбор. Выбор — список с
 * поиском (MultiCombobox), «выбрать всех из списка», выбранные — чипами с
 * крестиком. DOM-окружения в тестах нет: разметку смотрим через
 * react-dom/server, а нажатия — вызовом обработчиков из дерева элементов
 * (компоненты выбора без хуков — чистые функции от пропсов).
 */

const T = PLANS_BY_DAY_TEXT.add;

const EMPLOYEES = [
    { userId: 25, name: 'Анна' },
    { userId: 31, name: 'Борис' },
    { userId: 7, name: 'Вера' },
];
const OPTIONS = normEmployeeOptions(EMPLOYEES);
const INDICATORS = [{ code: 'calls_done', name: 'Звонки' }];

/** Элемент и все вложенные элементы из children — без отрисовки. */
const elementsOf = (node: ReactNode): ReactElement[] => {
    if (Array.isArray(node)) return node.flatMap(elementsOf);
    if (!isValidElement(node)) return [];
    const { children } = node.props as { children?: ReactNode };
    return [node, ...elementsOf(children)];
};

/** Пропсы первого элемента этого компонента в дереве. */
const propsOf = <P>(node: ReactNode, type: unknown): P | undefined =>
    elementsOf(node).find(element => element.type === type)?.props as
        | P
        | undefined;

const renderForm = (allowCommon: boolean): string =>
    renderToStaticMarkup(
        createElement(PlanNormAddForm, {
            indicators: INDICATORS,
            employees: EMPLOYEES,
            allowCommon,
            today: '2026-12-17',
            busy: false,
            onAdd: () => Promise.resolve(true),
        }),
    );

const picker = (
    patch: Partial<{
        allowCommon: boolean;
        recipients: PlanNormRecipients;
        selected: string[];
    }>,
) => {
    const onRecipients = vi.fn();
    const onSelected = vi.fn();
    const tree = PlanNormRecipientsPicker({
        allowCommon: true,
        recipients: 'selected',
        selected: [],
        options: OPTIONS,
        onRecipients,
        onSelected,
        ...patch,
    });
    return { tree, onRecipients, onSelected };
};

describe('форма новой нормы — «кому»', () => {
    it('с правом: по умолчанию «Все сотрудники», списка выбора нет', () => {
        const markup = renderForm(true);
        expect(markup).toContain('Все сотрудники');
        expect(markup).toContain('Выбрать сотрудников');
        expect(markup).not.toContain(T.noneSelected);
    });

    it('без права: пункта «все» нет, сразу выбор сотрудников и «выбрать всех»', () => {
        const markup = renderForm(false);
        expect(markup).not.toContain('Все сотрудники');
        expect(markup).toContain(T.noneSelected);
        expect(markup).toContain(`aria-label="${T.selectAll}"`);
        expect(markup).toContain(T.commonForbidden);
    });
});

describe('выбор сотрудников', () => {
    it('отметки в списке уходят в форму как есть', () => {
        const { tree, onSelected } = picker({});
        const combobox = propsOf<MultiComboboxProps>(tree, MultiCombobox);
        expect(combobox?.options).toEqual(OPTIONS);
        combobox?.onChange(['31', '25']);
        expect(onSelected).toHaveBeenCalledWith(['31', '25']);
    });

    it('«выбрать всех из списка» — выбранные первыми, остальные следом', () => {
        const { tree, onSelected } = picker({ selected: ['7'] });
        propsOf<IconActionProps>(tree, IconAction)?.onClick?.();
        expect(onSelected).toHaveBeenCalledWith(['7', '25', '31']);
    });

    it('все уже выбраны — кнопки «выбрать всех» нет', () => {
        const { tree } = picker({ selected: ['25', '31', '7'] });
        expect(propsOf(tree, IconAction)).toBeUndefined();
    });

    it('переключатель: «Выбрать сотрудников» — в режим выбора; чужое значение — мимо', () => {
        const { tree, onRecipients } = picker({ recipients: 'all' });
        expect(propsOf(tree, MultiCombobox)).toBeUndefined();
        const segmented = propsOf<MicroSegmentedProps>(tree, MicroSegmented);
        segmented?.onChange('selected');
        segmented?.onChange('employee');
        expect(onRecipients.mock.calls).toEqual([['selected']]);
    });

    it('без права переключателя нет', () => {
        const { tree } = picker({ allowCommon: false });
        expect(propsOf(tree, MicroSegmented)).toBeUndefined();
        expect(propsOf(tree, MultiCombobox)).toBeDefined();
    });
});

describe('выбранные — чипами с крестиком', () => {
    const items = [
        { value: '25', label: 'Анна' },
        { value: '404', label: 'Сотрудник №404' },
    ];

    it('имена и «Убрать: …» у каждого', () => {
        const markup = renderToStaticMarkup(
            createElement(PlanNormSelectedEmployees, {
                items,
                onRemove: () => undefined,
            }),
        );
        expect(markup).toContain('Анна');
        expect(markup).toContain('Сотрудник №404');
        expect(markup).toContain('aria-label="Убрать: Анна"');
        expect(markup).toContain(`aria-label="${T.selected}"`);
    });

    it('крестик убирает своего сотрудника', () => {
        const onRemove = vi.fn();
        const tree = PlanNormSelectedEmployees({ items, onRemove });
        const buttons = elementsOf(tree).filter(
            element => element.type === 'button',
        );
        expect(buttons).toHaveLength(2);
        (buttons[1]?.props as { onClick: () => void }).onClick();
        expect(onRemove).toHaveBeenCalledWith('404');
    });

    it('никого не выбрали — ничего не рисуем', () => {
        expect(
            PlanNormSelectedEmployees({ items: [], onRemove: () => undefined }),
        ).toBeNull();
    });
});
