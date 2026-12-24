import { createElement, type ComponentType, type PropsWithChildren } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { Store } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import type { IUserReportItem } from '@/modules/entities/user-report/type/user-report.type';
import { airtimeReducer } from '@/modules/entities/airtime/model/airtime-slice';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { applyReportData } from '@/modules/feature/report-flow/model/apply-report-data.thunk';
import {
    makeReportFlowStore,
    type TestStore,
} from '@/modules/feature/report-flow/model/__tests__/report-flow-fixtures';
import { UserReportStats } from '../UserReportStats';

/*
 * Плитки страницы сотрудника: заставка снимается по первому ответу сервера,
 * и страница видна раньше командного отчёта по событиям. Пока он считается,
 * «Результативные» — «—», а не 0; пришёл — число сотрудника.
 */

const StoreProvider = Provider as unknown as ComponentType<
    PropsWithChildren<{ store: Store }>
>;

const USER_ID = 1;
/** Свои события сотрудника уже пришли (список не пуст — плитки видны). */
const OWN_EVENTS = [{}] as unknown as IUserReportItem[];

const render = (store: TestStore): string =>
    renderToStaticMarkup(
        createElement(
            StoreProvider,
            { store: store as unknown as Store },
            createElement(UserReportStats, {
                report: OWN_EVENTS,
                userId: USER_ID,
            }),
        ),
    );

/** Значение плитки «Результативные». */
const resultativeTile = (markup: string): string | undefined =>
    /Результативные<\/p><div[^>]*>([^<]*)<\/div>/.exec(markup)?.[1];

const teamRow = {
    id: USER_ID,
    user: { ID: String(USER_ID) },
    userName: 'Имя1',
    kpi: [
        {
            id: 1,
            action: { innerCode: 'result_communication_done', name: 'Р' },
            count: 37,
        },
    ],
} as unknown as ReportData;

describe('UserReportStats — «Результативные» до командного отчёта', () => {
    it('события команды ещё считаются — «—», а не 0; пришли — число', () => {
        const store = makeReportFlowStore({
            tab: EReportType.EVENTS,
            reducers: { airtime: airtimeReducer },
        });
        store.dispatch(reportActions.setLoadingReportStatus(true));

        expect(resultativeTile(render(store))).toBe('—');

        store.dispatch(applyReportData([teamRow]));
        expect(resultativeTile(render(store))).toBe('37');
    });
});
