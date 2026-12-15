import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RTable } from '@workspace/april-ui';
import { RTABLE_FULL_PROPS, RTABLE_MINIMAL_PROPS } from './rtable.fixtures';

/*
 * RTable без новых пропсов (закрепления, плотность, группы колонок, своя
 * шапка колонки) рисует ту же разметку, что была до них: таблицу
 * используют ещё kpi-service, event-service, konstructor и AI-витрина, их
 * вид не должен измениться. Снимки сняты с прежней таблицы. Единственное
 * добавление — атрибут scope="col" у ячеек шапки (доступность, на вид не
 * влияет): без него разметка совпадает со снимком байт в байт.
 */

const SCOPE_COL = ' scope="col"';

const render = (props: typeof RTABLE_MINIMAL_PROPS): string =>
    renderToStaticMarkup(createElement(RTable, props));

const withoutScope = (markup: string): string =>
    markup.split(SCOPE_COL).join('');

const count = (markup: string, part: string): number =>
    markup.split(part).length - 1;

describe('RTable без новых пропсов — прежняя разметка', () => {
    it('минимальные пропсы', () => {
        expect(withoutScope(render(RTABLE_MINIMAL_PROPS))).toMatchSnapshot();
    });

    it('ссылки, аннотации, подсказки колонок и клик по шапке', () => {
        expect(withoutScope(render(RTABLE_FULL_PROPS))).toMatchSnapshot();
    });

    it('scope="col" — у каждой ячейки шапки и только у них', () => {
        const markup = render(RTABLE_FULL_PROPS);
        expect(count(markup, SCOPE_COL)).toBe(count(markup, '<th '));
        const head = markup.slice(0, markup.indexOf('</thead>'));
        expect(count(head, SCOPE_COL)).toBe(count(markup, SCOPE_COL));
    });

    it('новые пропсы явно выключены — разметка та же', () => {
        const off = render({
            ...RTABLE_FULL_PROPS,
            stickyFirstColumn: false,
            stickyHeader: false,
            density: 'default',
            columnGroups: undefined,
            renderColumnHeader: undefined,
        });
        expect(off).toBe(render(RTABLE_FULL_PROPS));
    });
});
