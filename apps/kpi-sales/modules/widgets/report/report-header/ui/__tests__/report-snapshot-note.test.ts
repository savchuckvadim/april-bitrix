import { createElement, type ComponentType, type PropsWithChildren } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { Store } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import {
    addReportDataDemand,
    resetReportDataDemands,
} from '@/modules/feature/report-flow/model/report-data-demand';
import {
    DEFAULT_KEY,
    makeReportFlowStore,
    type TestStore,
} from '@/modules/feature/report-flow/model/__tests__/report-flow-fixtures';
import {
    reportSnapshotActions,
    reportSnapshotReducer,
} from '@/modules/feature/report-snapshot/model/report-snapshot-slice';
import { ReportSnapshotNote } from '../ReportSnapshotNote';

/*
 * Подпись снимка в шапке на странице сотрудника: её заглавный показатель,
 * планы и конверсии считаются из командных событий и звонков — если те
 * показаны из снимка, подпись нужна и здесь.
 */

const { pathname } = vi.hoisted(() => ({ pathname: { value: '/report/user' } }));

vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

const StoreProvider = Provider as unknown as ComponentType<
    PropsWithChildren<{ store: Store }>
>;

const render = (store: TestStore): string =>
    renderToStaticMarkup(
        createElement(
            StoreProvider,
            { store: store as unknown as Store },
            createElement(ReportSnapshotNote),
        ),
    ).replace(/<[^>]+>/g, '');

/** Пришли на страницу сотрудника с «Дайджеста»: она сама заявила события. */
const userPageStore = (): TestStore => {
    const store = makeReportFlowStore({
        tab: EReportType.DIGEST,
        reducers: { reportSnapshot: reportSnapshotReducer },
    });
    addReportDataDemand('report');
    return store;
};

beforeEach(() => {
    pathname.value = '/report/user';
    resetReportDataDemands();
});

afterEach(() => {
    resetReportDataDemands();
});

describe('ReportSnapshotNote', () => {
    it('страница сотрудника, события из снимка — подпись «Цифры на … — обновляем…» видна', () => {
        const store = userPageStore();
        store.dispatch(
            reportSnapshotActions.shown({
                kind: 'report',
                requestKey: DEFAULT_KEY,
                savedAt: Date.now() - 60 * 60 * 1000,
            }),
        );

        expect(render(store)).toMatch(/^Цифры на .+ — обновляем…$/);
    });

    it('страница сотрудника, цифры свежие — подписи нет', () => {
        expect(render(userPageStore())).toBe('');
    });
});
