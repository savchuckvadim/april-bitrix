import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CompositionSectionItemView, CompositionSectionView } from '../../lib/composition-sections.util';
import type { WeightMarkKind } from '../../model/types';
import type { CompositionItemProps } from '../views/composition-item-props';
import { CompositionSummaryRow } from '../views/CompositionSummaryRow';
import { WeightMark } from '../WeightMark';

const mark = (value: number, kind: WeightMarkKind): string =>
    renderToStaticMarkup(createElement(WeightMark, { value, kind }));

const dotsIn = (html: string): number => html.split('size-1.5').length - 1;

describe('метка веса в плотном виде', () => {
    it('вес до пяти — точками', () => {
        expect(dotsIn(mark(0.5, 'dots'))).toBe(1);
        expect(dotsIn(mark(3, 'dots'))).toBe(3);
        expect(dotsIn(mark(4.5, 'dots'))).toBe(5);
        expect(dotsIn(mark(5, 'dots'))).toBe(5);
    });

    it('вес всех регионов — числом: ряд из 45 точек закрывал название и соседнюю колонку', () => {
        const html = mark(45, 'dots');
        expect(dotsIn(html)).toBe(0);
        expect(html).toBe(mark(45, 'number'));
        expect(dotsIn(mark(5.5, 'dots'))).toBe(0);
    });
});

describe('«Сводка»', () => {
    const item = (code: string, name: string): CompositionSectionItemView => ({
        code,
        name,
        weight: 1,
        checked: true,
        mark: 1,
        lt: null,
        freeBlock: null,
    });

    const items = [item('rus', 'Законодательство России'), item('reg', 'Региональное законодательство')];
    const section: CompositionSectionView = {
        code: 'npa',
        title: 'Нормативно-правовые акты',
        kind: 'infoblock',
        items,
        checkedItems: items,
        weight: 45.5,
    };

    const itemProps = ({ code, name, checked }: CompositionSectionItemView): CompositionItemProps => ({
        name: code === 'reg' ? 'Законодательство всех регионов России' : name,
        checked,
        onToggle: () => undefined,
        mark: null,
        trailing: null,
        footer: null,
    });

    it('региональный блок назван так же, как в остальных видах', () => {
        const html = renderToStaticMarkup(createElement(CompositionSummaryRow, { section, itemProps }));
        expect(html).toContain('Законодательство России, Законодательство всех регионов России');
        expect(html).not.toContain('Региональное законодательство');
    });
});
