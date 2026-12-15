import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RTable } from '@workspace/april-ui';
import { RTABLE_FULL_PROPS, RTABLE_MINIMAL_PROPS } from './rtable.fixtures';

/*
 * RTable без новых пропсов (закрепления, плотность, группы колонок, своя
 * шапка колонки) рисует ровно ту разметку, что была до них: таблицу
 * используют ещё kpi-service, event-service, konstructor и AI-витрина, их
 * вид не должен измениться. Снимки сняты с прежней таблицы.
 */

describe('RTable без новых пропсов — прежняя разметка', () => {
    it('минимальные пропсы', () => {
        expect(
            renderToStaticMarkup(createElement(RTable, RTABLE_MINIMAL_PROPS)),
        ).toMatchSnapshot();
    });

    it('ссылки, аннотации, подсказки колонок и клик по шапке', () => {
        expect(
            renderToStaticMarkup(createElement(RTable, RTABLE_FULL_PROPS)),
        ).toMatchSnapshot();
    });

    it('новые пропсы явно выключены — разметка та же', () => {
        const off = renderToStaticMarkup(
            createElement(RTable, {
                ...RTABLE_FULL_PROPS,
                stickyFirstColumn: false,
                stickyHeader: false,
                density: 'default',
                columnGroups: undefined,
                renderColumnHeader: undefined,
            }),
        );
        expect(off).toBe(
            renderToStaticMarkup(createElement(RTable, RTABLE_FULL_PROPS)),
        );
    });
});
