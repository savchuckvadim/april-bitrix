import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EReportDateMode } from '@/modules/entities/report/model/types/report/report-type';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { buildQuickPeriodView } from '../../lib/quick-period-view.util';
import { getReportDataNeeds } from '../../lib/report-data-needs.util';
import {
    applyFilterDraft,
    openFilterDraft,
} from '../filter-draft/report-filter-draft.thunks';
import { selectQuickPeriodMode, shiftReportPeriod } from '../quick-period.thunk';
import { loadSavedFilter, saveFilter } from '../report-flow-thunks';
import {
    CURRENT,
    filterOf,
    makeQuickPeriodStore,
    NOVEMBER_RANGE,
    shownOf,
    TODAY,
    type TestStore,
} from './quick-period.fixtures';

/*
 * Связь периодов шапки с фильтром (решение владельца 15.12): пролистанные
 * стрелками даты не сохраняются и не восстанавливаются; при входе в отчёт
 * открывается период фильтра (день / неделя / месяц — текущие, диапазон —
 * сохранённые даты); панель фильтров показывает период фильтра и подсказку
 * о пролистанном. Сеть замокана.
 */

const { save, getSaved } = vi.hoisted(() => ({
    save: vi.fn(),
    getSaved: vi.fn(),
}));

vi.mock('@/modules/entities/report/lib/api/filter-helper', () => ({
    ReportFilterHelper: class {
        save = save;
        getSaved = getSaved;
    },
}));
vi.mock('@/modules/app/lib/helper/logClient', () => ({
    logClient: vi.fn(),
}));
vi.mock('../request-active-report-data.thunk', () => ({
    requestActiveReportData: () => () => undefined,
}));

const WEEK = EReportDateMode.WEEK;
const MONTH = EReportDateMode.MONTH;
const RANGE = EReportDateMode.RANGE;

const monthStore = (): TestStore =>
    makeQuickPeriodStore({ period: { mode: MONTH, from: '', to: '' } });

const shiftAndSettle = (store: TestStore, ...steps: (1 | -1)[]): void => {
    steps.forEach(step => store.dispatch(shiftReportPeriod(step)));
    vi.advanceTimersByTime(400);
};

/** Даты, ушедшие в сохранённый фильтр. */
const savedDates = () => {
    expect(save).toHaveBeenCalledTimes(1);
    return save.mock.calls[0]?.[0]?.filter?.dates;
};

/** Сохранённый фильтр с сервера: только даты, без выбора сотрудников. */
const savedFilter = (dates: { mode: string; from?: string; to?: string }) => ({
    filter: {
        version: 2,
        actions: [],
        dates,
        selection: null,
        legacyUserIds: null,
    },
    defaultActions: [],
});

/** Вид периодов для шапки и панели (портал включил компоненту). */
const viewOf = (store: TestStore) => {
    const { report } = store.getState();
    return buildQuickPeriodView({
        enabled: true,
        needs: getReportDataNeeds(EReportType.All),
        shown: report.date,
        filter: report.filterPeriod,
        today: TODAY,
    });
};

beforeEach(() => {
    save.mockReset();
    save.mockResolvedValue(undefined);
    getSaved.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(TODAY);
});

afterEach(() => {
    vi.useRealTimers();
});

describe('листание не попадает в сохранённый фильтр', () => {
    it('«Месяц», пролистали на два назад: сохраняется только режим (панель закрыта и открыта)', async () => {
        const store = monthStore();
        shiftAndSettle(store, -1, -1);
        await store.dispatch(saveFilter());
        expect(savedDates()).toEqual({ mode: 'month' });

        save.mockClear();
        store.dispatch(openFilterDraft());
        await store.dispatch(saveFilter());
        expect(savedDates()).toEqual({ mode: 'month' });
    });

    it('«Диапазон», пролистали: сохраняются даты фильтра, а не пролистанные', async () => {
        const store = makeQuickPeriodStore();
        shiftAndSettle(store, -1);
        expect(shownOf(store)).toMatchObject({ from: '2026-10-12' });

        await store.dispatch(saveFilter());
        expect(savedDates()).toEqual({
            mode: 'custom',
            from: '2026-11-01',
            to: '2026-11-20',
        });

        save.mockClear();
        store.dispatch(openFilterDraft());
        await store.dispatch(saveFilter());
        expect(savedDates()).toEqual({
            mode: 'custom',
            from: '2026-11-01',
            to: '2026-11-20',
        });
    });

    it('режим, выбранный в шапке, — предпочтение фильтра: сохраняется режим', async () => {
        const store = makeQuickPeriodStore();
        store.dispatch(selectQuickPeriodMode(WEEK));
        shiftAndSettle(store, -1);
        await store.dispatch(saveFilter());
        expect(savedDates()).toEqual({ mode: 'week' });
    });
});

describe('при открытии отчёта — период фильтра', () => {
    it('«Неделя» и «Месяц» — текущие, пролистанное не восстанавливается', async () => {
        const store = monthStore();
        shiftAndSettle(store, -1, -1); // октябрь до «перезагрузки»

        getSaved.mockResolvedValue(savedFilter({ mode: 'week' }));
        await store.dispatch(loadSavedFilter());
        expect(shownOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });
        expect(filterOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });
        expect(store.getState().report.date).not.toHaveProperty('anchor');

        getSaved.mockResolvedValue(savedFilter({ mode: 'month' }));
        await store.dispatch(loadSavedFilter());
        expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });
        expect(viewOf(store).isShifted).toBe(false);
    });

    it('«Диапазон» — сохранённые даты', async () => {
        const store = monthStore();
        shiftAndSettle(store, -1);
        getSaved.mockResolvedValue(
            savedFilter({ mode: 'custom', from: '2026-10-05', to: '2026-10-25' }),
        );
        await store.dispatch(loadSavedFilter());
        const range = { mode: RANGE, from: '2026-10-05', to: '2026-10-25' };
        expect(shownOf(store)).toEqual(range);
        expect(filterOf(store)).toEqual(range);
    });
});

describe('панель фильтров после листания', () => {
    it('показывает свой режим и подсказку «Сейчас открыт: ноябрь 2026»', () => {
        const store = monthStore();
        shiftAndSettle(store, -1);
        store.dispatch(openFilterDraft());

        expect(store.getState().reportFilterDraft.date).toEqual({
            mode: MONTH,
            ...CURRENT.month,
        });
        expect(viewOf(store)).toMatchObject({
            isShifted: true,
            inlineLabel: 'ноябрь 2026',
        });
    });

    it('после «Применить» подсказки нет: открыт период фильтра', () => {
        const store = monthStore();
        shiftAndSettle(store, -1);
        store.dispatch(openFilterDraft());
        store.dispatch(applyFilterDraft());
        expect(viewOf(store).isShifted).toBe(false);
        expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });
    });

    it('без листания подсказки нет', () => {
        expect(viewOf(makeQuickPeriodStore()).isShifted).toBe(false);
        expect(shownOf(makeQuickPeriodStore())).toEqual(NOVEMBER_RANGE);
    });
});
