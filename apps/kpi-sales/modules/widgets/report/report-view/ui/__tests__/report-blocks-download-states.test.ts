import { createElement, type ComponentType, type PropsWithChildren } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { Store } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import type { ReportProvisional } from '@/modules/entities/report/model/types/report/report-provisional.type';
import { REPORT_NOT_COUNTED_CELL } from '@/modules/entities/report/lib/report-pending.util';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { airtimeReducer } from '@/modules/entities/airtime/model/airtime-slice';
import { financeReducer } from '@/modules/entities/finance/model/finance-slice';
import { conversionsReducer } from '@/modules/feature/report-conversions/model/conversions-slice';
import { mergedReportReducer } from '@/modules/feature/merged-kpi-calling-report/model/MergedReportSlice';
import { plansReducer } from '@/modules/feature/plans/model/plans-slice';
import { portalViewReducer } from '@/modules/feature/portal-view/model/portal-view-slice';
import { reportSnapshotReducer } from '@/modules/feature/report-snapshot/model/report-snapshot-slice';
import { uiSettingsReducer } from '@/modules/feature/ui-settings/model/ui-settings-slice';
import { applyReportData } from '@/modules/feature/report-flow/model/apply-report-data.thunk';
import { REPORT_LOAD_FAILURE_KIND } from '@/modules/shared/lib/report-load-failure/report-load-failure';
import {
    makeReportFlowStore,
    type TestStore,
} from '@/modules/feature/report-flow/model/__tests__/report-flow-fixtures';
import { REPORT_BLOCKS_TEXT } from '../../lib/report-blocks.texts';
import { CallingsReportBlock } from '../blocks/CallingsReportBlock';
import { KpiReportBlock } from '../blocks/KpiReportBlock';
import { MergedReportBlock } from '../blocks/MergedReportBlock';

/*
 * Блоки тела отчёта на настоящем сторе:
 * - CSV блока — по правилу Excel: пока цифры предварительные (отчёт по
 *   частям), кнопка неактивна — в файле нет ни пометки, ни колонки, которая
 *   ещё считается; на итоге — активна;
 * - статистика звонков пришла пустой — «нет данных», а не пустое место;
 * - итог не пришёл после предварительных цифр — колонка, которую так и не
 *   досчитали, пишет «—» с подсказкой про «Повторить», а не «ещё считается».
 */

const StoreProvider = Provider as unknown as ComponentType<
    PropsWithChildren<{ store: Store }>
>;

const makeStore = (): TestStore =>
    makeReportFlowStore({
        reducers: {
            airtime: airtimeReducer,
            conversions: conversionsReducer,
            finance: financeReducer,
            mergedReport: mergedReportReducer,
            plans: plansReducer,
            portalView: portalViewReducer,
            reportSnapshot: reportSnapshotReducer,
            uiSettings: uiSettingsReducer,
        },
    });

const render = (store: TestStore, element: ComponentType<{ wrapped?: boolean }>, wrapped = true): string =>
    renderToStaticMarkup(
        createElement(
            StoreProvider,
            { store: store as unknown as Store },
            createElement(element, { wrapped }),
        ),
    );

/** Тексты ячеек (td) таблиц. */
const cellTexts = (markup: string): string[] =>
    [...markup.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(match =>
        (match[1] ?? '').replace(/<[^>]+>/g, '').trim(),
    );

/**
 * Кнопка «Скачать CSV» блока неактивна: у открывающего тега есть атрибут
 * disabled (не путать с классами вида disabled:opacity-50). Кнопки нет —
 * undefined.
 */
const isCsvDisabled = (markup: string): boolean | undefined => {
    const attrs = [
        ...markup.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g),
    ].find(match => (match[2] ?? '').includes('CSV'))?.[1];
    return attrs === undefined ? undefined : /\sdisabled=""/.test(attrs);
};

const action = (innerCode: string, name: string) => ({ innerCode, name });
const row = (id: number, calls: number): ReportData =>
    ({
        id,
        user: { ID: String(id) },
        userName: `Имя${id}`,
        kpi: [
            { id: 1, action: action('call_done', 'Звонок'), count: calls },
            {
                id: 2,
                action: action('tasks_overdue', 'Просрочено (задачи)'),
                count: 0,
            },
        ],
    }) as unknown as ReportData;
const ROWS = [row(1, 5), row(2, 7)];

/** Предварительные цифры: хранилище на 09:31, задачи ещё считаются. */
const PROVISIONAL: ReportProvisional = {
    dataAsOf: '2026-11-20T06:31:00.000Z',
    pending: ['tasks_overdue'],
    generatedAt: '2026-11-20T06:40:00.000Z',
};
/** Свежие цифры, не хватает только колонки задач. */
const FRESH_PENDING: ReportProvisional = {
    dataAsOf: null,
    pending: ['tasks_overdue'],
    generatedAt: '2026-11-20T06:40:00.000Z',
};

describe('CSV блоков — по правилу Excel', () => {
    it('события: предварительные цифры — CSV неактивна; итог — активна', () => {
        const store = makeStore();
        store.dispatch(applyReportData(ROWS, null, PROVISIONAL));

        expect(isCsvDisabled(render(store, KpiReportBlock))).toBe(true);

        store.dispatch(applyReportData(ROWS));
        expect(isCsvDisabled(render(store, KpiReportBlock))).toBe(false);
    });

    it('объединённый: события предварительные — CSV неактивна; оба итога — активна', () => {
        const store = makeStore();
        store.dispatch(callingStatisticsActions.setFetched([]));
        store.dispatch(applyReportData(ROWS, null, PROVISIONAL));

        expect(isCsvDisabled(render(store, MergedReportBlock))).toBe(true);

        store.dispatch(applyReportData(ROWS));
        expect(isCsvDisabled(render(store, MergedReportBlock))).toBe(false);
    });

    it('звонки: статистика ещё считается — CSV неактивна', () => {
        const store = makeStore();
        store.dispatch(callingStatisticsActions.setLoading(true));

        expect(isCsvDisabled(render(store, CallingsReportBlock))).toBe(true);

        store.dispatch(callingStatisticsActions.setFetched([]));
        expect(isCsvDisabled(render(store, CallingsReportBlock))).toBe(false);
    });
});

describe('состояния блока звонков', () => {
    it('статистика пришла пустой — «нет данных», а не пустое место', () => {
        const store = makeStore();
        store.dispatch(callingStatisticsActions.setFetched([]));

        const markup = render(store, CallingsReportBlock, false);

        expect(markup).toContain(REPORT_BLOCKS_TEXT.empty);
    });
});

describe('итог не пришёл после предварительных цифр', () => {
    it('колонка, которую не досчитали, — «—» с подсказкой про «Повторить», а не «…»', () => {
        const store = makeStore();
        store.dispatch(applyReportData(ROWS, null, FRESH_PENDING));
        store.dispatch(
            reportActions.setReportFailed({
                kind: REPORT_LOAD_FAILURE_KIND.calculation,
                keepsData: true,
                forceRefresh: false,
            }),
        );

        const markup = render(store, KpiReportBlock, false);
        const cells = cellTexts(markup);

        expect(markup).toContain('Просрочено (задачи)');
        // Таблица и итог: в каждой строке и в итоге — «—», «…» нет нигде.
        expect(
            cells.filter(text => text === REPORT_NOT_COUNTED_CELL.display).length,
        ).toBeGreaterThanOrEqual(ROWS.length + 1);
        expect(cells).not.toContain('…');
    });
});
