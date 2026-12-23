import { createElement, type ComponentType, type PropsWithChildren } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { Store } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { Filter } from '@/modules/entities/report/model/types/report/report-type';
import { portalViewReducer } from '@/modules/feature/portal-view/model/portal-view-slice';
import {
    makeReportFlowStore,
    type TestStore,
} from '@/modules/feature/report-flow/model/__tests__/report-flow-fixtures';
import { KpiReportSkeleton } from '../blocks/KpiReportSkeleton';

/*
 * Каркас таблицы событий, пока цифр нет: сотрудники из структуры (выбраны 1
 * и 2 — их и показываем) и прочерки, а не нули.
 */

const StoreProvider = Provider as unknown as ComponentType<
    PropsWithChildren<{ store: Store }>
>;

const makeStore = (): TestStore =>
    makeReportFlowStore({ reducers: { portalView: portalViewReducer } });

const render = (store: TestStore): string =>
    renderToStaticMarkup(
        createElement(
            StoreProvider,
            { store: store as unknown as Store },
            createElement(KpiReportSkeleton),
        ),
    );

/** Тексты ячеек (td) таблицы. */
const cellTexts = (markup: string): string[] =>
    [...markup.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(match =>
        (match[1] ?? '').replace(/<[^>]+>/g, '').trim(),
    );

describe('KpiReportSkeleton', () => {
    it('имена выбранных сотрудников из структуры и прочерки вместо чисел', () => {
        const cells = cellTexts(render(makeStore()));

        expect(cells).toEqual(['Имя1', '—', 'Имя2', '—']);
        expect(cells).not.toContain('0');
    });

    it('показатели прошлого ответа известны — колонки по ним, в каждой «—»', () => {
        const store = makeStore();
        store.dispatch(
            reportActions.setFetchedActions({
                actions: [
                    { innerCode: 'call_done', name: 'Звонок' },
                    { innerCode: 'presentation_done', name: 'Презентация' },
                ] as unknown as Filter[],
                currentFilter: null,
            }),
        );
        const markup = render(store);

        expect(markup).toContain('Звонок');
        expect(markup).toContain('Презентация');
        expect(cellTexts(markup)).toEqual(['Имя1', '—', '—', 'Имя2', '—', '—']);
    });
});
