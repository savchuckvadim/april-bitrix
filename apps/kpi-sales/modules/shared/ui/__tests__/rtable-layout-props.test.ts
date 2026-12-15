import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
    RTABLE_COMPACT_CELL_CLASS,
    RTABLE_COMPACT_HEADER_TEXT_CLASS,
    RTABLE_HEADER_TEXT_CLASS,
    RTABLE_STICKY_FIRST_CELL_CLASS,
    RTABLE_STICKY_HEADER_CLASS,
    RTABLE_STICKY_ROW_HOVER_CLASS,
    RTABLE_STICKY_SCROLL_CLASS,
    RTABLE_STICKY_SCROLL_MIN_ROWS,
    RTable,
    resolveColumnGroups,
    type RTableProps,
} from '@workspace/april-ui';
import {
    RTABLE_FULL_PROPS,
    RTABLE_ROWS,
    rtableManyRows,
} from './rtable.fixtures';

/*
 * Необязательные пропсы вида RTable: каждый включает только своё и
 * не трогает остальное (разметка без них — rtable-default-markup.test.ts).
 */

const render = (patch: Partial<RTableProps>): string =>
    renderToStaticMarkup(
        createElement(RTable, { ...RTABLE_FULL_PROPS, ...patch }),
    );

const count = (markup: string, part: string): number =>
    markup.split(part).length - 1;

/** Атрибут class в разметке — с экранированными `&` и `>`. */
const classAttr = (classes: string): string =>
    classes.replace(/&/g, '&amp;').replace(/>/g, '&gt;');

const ROWS = RTABLE_ROWS.length;

describe('stickyFirstColumn', () => {
    it('первая ячейка шапки и имена всех строк закреплены', () => {
        const markup = render({ stickyFirstColumn: true });
        expect(count(markup, 'sticky left-0 z-10 bg-popover')).toBe(ROWS + 1);
        expect(markup).toContain('shadow-[inset_-1px_0_0_var(--border)');
    });

    it('подсветка строки при наведении — у закреплённых имён, не у шапки', () => {
        const markup = render({ stickyFirstColumn: true });
        const hover = classAttr(RTABLE_STICKY_ROW_HOVER_CLASS);
        expect(count(markup, hover)).toBe(ROWS);
        const head = markup.slice(0, markup.indexOf('</thead>'));
        expect(head).not.toContain(hover);
    });

    it('шапка не закреплена, контейнер не ограничен по высоте', () => {
        const markup = render({ stickyFirstColumn: true });
        expect(markup).not.toContain(RTABLE_STICKY_HEADER_CLASS);
        expect(markup).not.toContain('max-h-[70vh]');
    });
});

describe('stickyHeader', () => {
    it('шапка закреплена; короткая таблица высотой не ограничена', () => {
        const markup = render({ stickyHeader: true });
        expect(markup).toContain(
            `class="${classAttr(`[&_tr]:border-b ${RTABLE_STICKY_HEADER_CLASS}`)}"`,
        );
        expect(markup).not.toContain('max-h-[70vh]');
    });

    it('длинная таблица прокручивается сама, колесо у края листает страницу', () => {
        const many = render({
            stickyHeader: true,
            data: rtableManyRows(RTABLE_STICKY_SCROLL_MIN_ROWS + 1),
        });
        expect(many).toContain(classAttr(RTABLE_STICKY_SCROLL_CLASS));
        expect(many).not.toContain('overscroll');
        const border = render({
            stickyHeader: true,
            data: rtableManyRows(RTABLE_STICKY_SCROLL_MIN_ROWS),
        });
        expect(border).not.toContain('max-h-[70vh]');
    });

    it('первый столбец не закреплён', () => {
        expect(render({ stickyHeader: true })).not.toContain(
            RTABLE_STICKY_FIRST_CELL_CLASS,
        );
    });
});

describe('density="compact"', () => {
    it('шапка переносится в 2–3 строки вместо обрезки одной строкой', () => {
        const markup = render({ density: 'compact' });
        expect(markup).toContain(RTABLE_COMPACT_HEADER_TEXT_CLASS);
        expect(markup).not.toContain(`class="${RTABLE_HEADER_TEXT_CLASS}"`);
        expect(markup).toContain('h-auto px-1.5 py-1');
    });

    it('у ячеек значений и имён — меньшие отступы', () => {
        const markup = render({ density: 'compact' });
        const columns = RTABLE_ROWS[0]?.actions.length ?? 0;
        // значения + имена строк
        expect(count(markup, RTABLE_COMPACT_CELL_CLASS)).toBeGreaterThanOrEqual(
            ROWS * (columns + 1),
        );
    });

    it('density="default" — как без пропса', () => {
        expect(render({ density: 'default' })).toBe(render({}));
    });
});

describe('columnGroups', () => {
    const groups = [
        { key: 'call', label: 'Звонок', span: 3 },
        { key: 'presentation_done', label: null, span: 1 },
    ];

    const headOf = (markup: string): string =>
        markup.slice(markup.indexOf('<thead'), markup.indexOf('</thead>'));

    /** Открывающий тег подписи группы (ячейка со scope="colgroup"). */
    const groupTag = (row: string): string =>
        row.split('<th').find(tag => tag.includes('scope="colgroup"')) ?? '';

    const rowsOf = (markup: string): [string, string] => {
        const [first = '', second = ''] = headOf(markup).split('</tr>');
        return [first, second];
    };

    it('две строки шапки: подпись группы над её колонками, ячеек на две строки нет', () => {
        const head = headOf(render({ columnGroups: groups }));
        expect(count(head, '<tr')).toBe(2);
        expect(head).toContain('colSpan="3"');
        expect(head).toContain('>Звонок</th>');
        expect(head).toContain('scope="colgroup"');
        // линия под строкой групп сплошная: ни одна ячейка не тянется вниз
        expect(head).not.toContain('rowSpan');
        // каждая колонка показателя — ровно одна ячейка шапки
        for (const action of RTABLE_ROWS[0]?.actions ?? []) {
            expect(count(head, `>${action.name}</span>`)).toBe(1);
        }
    });

    it('верхняя строка — только группы; все подписи колонок и «Менеджер» — в нижней', () => {
        const [first, second] = rowsOf(render({ columnGroups: groups }));
        expect(first).toContain('>Звонок</th>');
        expect(first).not.toContain('Менеджер');
        for (const action of RTABLE_ROWS[0]?.actions ?? []) {
            expect(first).not.toContain(action.name);
            expect(second).toContain(`>${action.name}</span>`);
        }
        expect(second).toContain('Менеджер');
        // над первым столбцом и колонкой вне группы — пустые клетки
        expect(count(first, '<th ')).toBe(3);
        expect(count(first, 'aria-hidden="true"')).toBe(2);
    });

    it('нижняя строка — та же, что у однострочной шапки (заливка колонок только в ней)', () => {
        const filled = RTABLE_ROWS.map(row => ({
            ...row,
            actions: row.actions.map((action, index) =>
                index === 0
                    ? { ...action, headerClassName: 'bg-info/15' }
                    : action,
            ),
        }));
        const [first, second] = rowsOf(
            render({ data: filled, columnGroups: groups }),
        );
        const single = headOf(render({ data: filled }));
        expect(first).not.toContain('bg-info/15');
        expect(single).toContain(second);
    });

    it('одна линия у закреплённого столбца: у группы с первой колонки нет левой границы', () => {
        const [first] = rowsOf(
            render({ columnGroups: groups, stickyFirstColumn: true }),
        );
        const label = groupTag(first);
        expect(label).not.toContain('border-l');
        // справа — разделитель с колонкой вне группы
        expect(label).toContain('border-r');
        // над «Менеджером» — закреплённая клетка с той же линией
        expect(count(first, 'sticky left-0 z-10 bg-popover')).toBe(1);
    });

    it('группа не с первой колонки — разделитель слева, у правого края — без правого', () => {
        const [first] = rowsOf(
            render({
                columnGroups: [
                    { key: 'plan', label: null, span: 1 },
                    { key: 'call', label: 'Звонок', span: 3 },
                ],
            }),
        );
        expect(groupTag(first)).toContain('border-l');
        expect(groupTag(first)).not.toContain('border-r');
    });

    it('неверные группы (сумма колонок не сходится) — однострочная шапка', () => {
        const bad = [{ key: 'call', label: 'Звонок', span: 2 }];
        expect(render({ columnGroups: bad })).toBe(render({}));
    });

    it('resolveColumnGroups: нулевой span, все без подписи, пустые колонки — null', () => {
        expect(
            resolveColumnGroups([{ key: 'a', label: 'А', span: 0 }], 0),
        ).toBeNull();
        expect(
            resolveColumnGroups(
                [
                    { key: 'a', label: 'А', span: 0 },
                    { key: 'b', label: 'Б', span: 2 },
                ],
                2,
            ),
        ).toBeNull();
        expect(
            resolveColumnGroups([{ key: 'a', label: null, span: 2 }], 2),
        ).toBeNull();
        expect(resolveColumnGroups(groups, 4)).toBe(groups);
    });
});

describe('renderColumnHeader', () => {
    it('заменяет видимый текст шапки, ячейки значений не трогает', () => {
        const markup = render({
            renderColumnHeader: action => `★${action.code ?? ''}`,
        });
        expect(markup).toContain('>★call_done</span>');
        expect(markup).not.toContain('>Звонок совершен</span>');
        // подсказка колонки и клик по шапке — как раньше
        expect(markup).toContain('role="button"');
        expect(markup).toContain('<span aria-hidden="true">*</span>');
    });
});

describe('все пропсы вместе', () => {
    it('закрепления, плотность и группы не мешают друг другу', () => {
        const markup = render({
            stickyFirstColumn: true,
            stickyHeader: true,
            density: 'compact',
            columnGroups: [{ key: 'all', label: 'Все', span: 4 }],
        });
        expect(markup).toContain(RTABLE_STICKY_HEADER_CLASS);
        // «Менеджер», клетка над ним в строке групп и имена строк
        expect(count(markup, 'sticky left-0 z-10 bg-popover')).toBe(ROWS + 2);
        expect(markup).toContain('colSpan="4"');
        expect(markup).toContain(RTABLE_COMPACT_HEADER_TEXT_CLASS);
    });
});
