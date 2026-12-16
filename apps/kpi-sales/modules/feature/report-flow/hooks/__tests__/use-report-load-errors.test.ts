import {
    createElement,
    type ComponentType,
    type PropsWithChildren,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import type { Store } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import {
    addReportDataDemand,
    resetReportDataDemands,
} from '../../model/report-data-demand';
import {
    makeReportFlowStore,
    type TestStore,
} from '../../model/__tests__/report-flow-fixtures';
import { useActiveReportDataNeeds } from '../use-active-report-data-needs';
import { useReportLoadErrors } from '../use-report-load-errors';

/*
 * Плашка ошибки над отчётом (useReportLoadErrors) и нужды для неё
 * (useActiveReportDataNeeds): учитывают заявки страницы сотрудника, которые
 * живут вне стора. Плашка — только там, где «Повторить» что-то запросит, и
 * не в окне ~400 мс после стрелок. Рендер на сервере (react-dom/server):
 * хук читает текущий снимок заявок; перерисовку по подписке проверяет
 * report-data-demand.test.
 */

const CALLINGS_FAILED = {
    kind: 'transport',
    keepsData: false,
    forceRefresh: false,
} as const;

const NoticeProbe = () => {
    const { failed } = useReportLoadErrors();
    return createElement(
        'output',
        null,
        failed.map(item => item.source).join(','),
    );
};

const NeedsProbe = () => {
    const needs = useActiveReportDataNeeds();
    return createElement(
        'output',
        null,
        `${String(needs.events)}/${String(needs.callings)}`,
    );
};

/** Provider стора с необязательными children (для createElement). */
const StoreProvider = Provider as unknown as ComponentType<
    PropsWithChildren<{ store: Store }>
>;

const render = (store: TestStore, probe: ComponentType) =>
    renderToStaticMarkup(
        createElement(
            StoreProvider,
            { store: store as unknown as Store },
            createElement(probe),
        ),
    ).replace(/<[^>]+>/g, '');

const failedCallingsStore = (tab: EReportType): TestStore => {
    const store = makeReportFlowStore({ tab });
    store.dispatch(callingStatisticsActions.setFailed(CALLINGS_FAILED));
    return store;
};

beforeEach(() => {
    resetReportDataDemands();
});

afterEach(() => {
    resetReportDataDemands();
});

describe('useReportLoadErrors — плашка там, где «Повторить» что-то запросит', () => {
    it('«Все»: звонки упали — плашка про звонки', () => {
        expect(render(failedCallingsStore(EReportType.All), NoticeProbe)).toBe(
            'calling',
        );
    });

    it('«Дайджест» без заявок: звонки не нужны — плашки нет (кнопка была бы мёртвой)', () => {
        expect(
            render(failedCallingsStore(EReportType.DIGEST), NoticeProbe),
        ).toBe('');
    });

    it('«Дайджест» → страница сотрудника заявила звонки — плашка с «Повторить» есть', () => {
        const store = failedCallingsStore(EReportType.DIGEST);
        addReportDataDemand('calling');
        expect(render(store, NoticeProbe)).toBe('calling');
    });

    it('вернулись со страницы сотрудника (заявка снята) — плашка уходит', () => {
        const store = failedCallingsStore(EReportType.DIGEST);
        const release = addReportDataDemand('calling');
        expect(render(store, NoticeProbe)).toBe('calling');
        release();
        expect(render(store, NoticeProbe)).toBe('');
    });

    it('окно ~400 мс после стрелок — плашки нет: ошибка от прежнего периода', () => {
        const store = failedCallingsStore(EReportType.All);
        store.dispatch(reportActions.setPeriodRequestScheduled(true));
        expect(render(store, NoticeProbe)).toBe('');
    });
});

describe('useActiveReportDataNeeds', () => {
    it('нужды вкладки плюс заявки вне её', () => {
        const store = makeReportFlowStore({ tab: EReportType.DIGEST });
        expect(render(store, NeedsProbe)).toBe('false/false');
        addReportDataDemand('report');
        expect(render(store, NeedsProbe)).toBe('true/false');
    });
});
