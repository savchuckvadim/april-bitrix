import { createElement, type ComponentType, type PropsWithChildren } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { Store } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { ReportProvisional } from '@/modules/entities/report/model/types/report/report-provisional.type';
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
 * Подпись рядом с периодом, пока цифры не окончательные: снимок браузера
 * («Цифры на … — обновляем…») или предварительные цифры отчёта по частям
 * («Данные на ЧЧ:ММ — обновляем…»). Видна всем (не только
 * суперпользователю), одновременно — только одна; с итогом исчезает. И на
 * странице сотрудника: её заглавный показатель, планы и конверсии
 * считаются из командных событий и звонков.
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

/** Вкладка «Все»: обычный пользователь (стор фикстуры — не суперпользователь). */
const reportPageStore = (): TestStore =>
    makeReportFlowStore({
        tab: EReportType.All,
        reducers: { reportSnapshot: reportSnapshotReducer },
    });

const GENERATED_AT = '2026-11-20T06:40:00.000Z';
const PROVISIONAL: ReportProvisional = {
    dataAsOf: '2026-11-20T06:31:00.000Z',
    pending: ['tasks_overdue'],
    generatedAt: GENERATED_AT,
};

/** На экране события: предварительные (provisional) или итог (null). */
const showEvents = (store: TestStore, provisional: ReportProvisional | null) =>
    store.dispatch(
        reportActions.setFetchedReport({
            report: [],
            dateFieldId: '',
            actionFieldId: '',
            calculation: provisional ? null : { generatedAt: GENERATED_AT },
            provisional,
        }),
    );

const showSnapshot = (store: TestStore, kind: 'report' | 'calling') =>
    store.dispatch(
        reportSnapshotActions.shown({
            kind,
            requestKey: DEFAULT_KEY,
            savedAt: Date.now() - 60 * 60 * 1000,
        }),
    );

beforeEach(() => {
    pathname.value = '/report/user';
    resetReportDataDemands();
});

afterEach(() => {
    resetReportDataDemands();
});

describe('ReportSnapshotNote — снимок браузера', () => {
    it('страница сотрудника, события из снимка — подпись «Цифры на … — обновляем…» видна', () => {
        const store = userPageStore();
        showSnapshot(store, 'report');

        expect(render(store)).toMatch(/^Цифры на .+ — обновляем…$/);
    });

    it('страница сотрудника, цифры свежие — подписи нет', () => {
        expect(render(userPageStore())).toBe('');
    });
});

describe('ReportSnapshotNote — предварительные цифры (отчёт по частям)', () => {
    beforeEach(() => {
        pathname.value = '/report';
    });

    it('видна всем: «Данные на ЧЧ:ММ — обновляем…»', () => {
        const store = reportPageStore();
        expect(store.getState().app.bitrix.isSuperUser).toBeFalsy();
        showEvents(store, PROVISIONAL);

        expect(render(store)).toMatch(/^Данные на \d\d:\d\d — обновляем…$/);
    });

    it('итог пришёл — подпись исчезла', () => {
        const store = reportPageStore();
        showEvents(store, PROVISIONAL);
        showEvents(store, null);

        expect(render(store)).toBe('');
    });

    it('снимок событий заменён предварительными цифрами — видна только их подпись', () => {
        const store = reportPageStore();
        showSnapshot(store, 'report');
        showEvents(store, PROVISIONAL);

        expect(render(store)).toMatch(/^Данные на \d\d:\d\d — обновляем…$/);
    });

    it('звонки ещё из снимка, события предварительные — одна подпись, снимка', () => {
        const store = reportPageStore();
        showEvents(store, PROVISIONAL);
        showSnapshot(store, 'calling');

        const text = render(store);
        expect(text).toMatch(/^Цифры на .+ — обновляем…$/);
        expect(text).not.toContain('Данные на');
    });

    it('страница сотрудника тоже показывает подпись предварительных цифр', () => {
        pathname.value = '/report/user';
        const store = userPageStore();
        showEvents(store, PROVISIONAL);

        expect(render(store)).toMatch(/^Данные на \d\d:\d\d — обновляем…$/);
    });
});
