import { createElement, type ComponentType, type PropsWithChildren, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { combineReducers, configureStore, type Store } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { appReducer } from '@/modules/app/model/AppSlice';
import KPIReportTable from '../ui/Tables/KPIReportTable';
import { KPIReportTotalTable } from '../ui/Tables/KPIReportTotalTable';
import type { Filter, ReportData } from '../model/types/report/report-type';

/*
 * Таблицы событий с предварительными цифрами: колонка, которая ещё
 * считается («Просрочено (задачи)»), видна на своём месте, но в ячейках и в
 * итоге — «…», а не ноль. Строки приходят уже без неё (useReport).
 */

const StoreProvider = Provider as unknown as ComponentType<
    PropsWithChildren<{ store: Store }>
>;
const store = configureStore({ reducer: combineReducers({ app: appReducer }) });

const render = (element: ReactElement): string =>
    renderToStaticMarkup(
        createElement(StoreProvider, { store: store as unknown as Store }, element),
    );

/** Тексты ячеек значений (td). */
const cellTexts = (markup: string): string[] =>
    [...markup.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(match =>
        (match[1] ?? '').replace(/<[^>]+>/g, '').trim(),
    );

const CALL_DONE = { innerCode: 'call_done', name: 'Звонок' } as unknown as Filter;
const OVERDUE = {
    innerCode: 'tasks_overdue',
    name: 'Просрочено (задачи)',
} as unknown as Filter;

/** Строки без колонки задач — так их отдаёт useReport при pending. */
const rows = [3, 4].map(
    id =>
        ({
            id,
            user: { ID: id },
            userName: `Сотрудник ${id}`,
            kpi: [{ id: 1, action: CALL_DONE, count: id }],
        }) as unknown as ReportData,
);

describe('таблица событий: колонка, которая ещё считается', () => {
    it('в каждой строке — «…» вместо числа, колонка на месте', () => {
        const markup = render(
            createElement(KPIReportTable, { report: rows, pendingColumns: [OVERDUE] }),
        );
        const cells = cellTexts(markup);

        expect(markup).toContain('Просрочено (задачи)');
        expect(cells.filter(text => text === '…')).toHaveLength(2);
        expect(cells).toContain('3');
        expect(cells).toContain('4');
        expect(cells).not.toContain('0');
    });

    it('итог колонки — «…», а не сумма нулей', () => {
        const markup = render(
            createElement(KPIReportTotalTable, { report: rows, pendingColumns: [OVERDUE] }),
        );
        const cells = cellTexts(markup);

        expect(cells).toContain('…');
        expect(cells).toContain('7');
        expect(cells).not.toContain('0');
    });

    it('ничего не считается — таблица как раньше, без «…»', () => {
        const markup = render(createElement(KPIReportTable, { report: rows }));
        expect(cellTexts(markup)).not.toContain('…');
        expect(markup).not.toContain('Просрочено (задачи)');
    });
});
