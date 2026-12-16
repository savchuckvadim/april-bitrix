import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EReportDateMode } from '@/modules/entities/report/model/types/report/report-type';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { buildQuickPeriodView } from '../../lib/quick-period-view.util';
import { getReportDataNeeds } from '../../lib/report-data-needs.util';
import { openFilterDraft } from '../filter-draft/report-filter-draft.thunks';
import { shiftReportPeriod } from '../quick-period.thunk';
import { saveFilter } from '../report-flow-thunks';
import { showReportFromDate } from '../show-report-from-date.thunk';
import {
    CURRENT,
    filterOf,
    makeQuickPeriodStore,
    shownOf,
    TODAY,
    type TestStore,
} from './quick-period.fixtures';

/*
 * «Показать с даты» в пустой AI-матрице (разборы раньше даты сравнимости):
 * фильтр переходит в «Диапазон» с этой даты по конец показанного периода.
 * Раньше менялась только дата начала, а быстрый режим оставался: подписи,
 * подсказка «Сейчас открыт: …» и «Сохранить фильтр» показывали не тот
 * период. Сеть замокана.
 */

const { save } = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock('@/modules/entities/report/lib/api/filter-helper', () => ({
    ReportFilterHelper: class {
        save = save;
        getSaved = vi.fn();
    },
}));
vi.mock('@/modules/app/lib/helper/logClient', () => ({
    logClient: vi.fn(),
}));
vi.mock('../request-active-report-data.thunk', () => ({
    requestActiveReportData: () => () => undefined,
}));

const RANGE = EReportDateMode.RANGE;
const MONTH = EReportDateMode.MONTH;

const monthStore = (): TestStore =>
    makeQuickPeriodStore({
        tab: EReportType.AI,
        period: { mode: MONTH, from: '', to: '' },
    });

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
    vi.useFakeTimers();
    vi.setSystemTime(TODAY);
});

afterEach(() => {
    vi.useRealTimers();
});

describe('«Показать с даты» — фильтр переходит в «Диапазон»', () => {
    it('«Месяц»: с даты сравнимости по конец месяца, режим — «Диапазон»', () => {
        const store = monthStore();
        store.dispatch(showReportFromDate('2026-12-10'));

        const expected = { mode: RANGE, from: '2026-12-10', to: CURRENT.month.to };
        expect(filterOf(store)).toEqual(expected);
        expect(shownOf(store)).toEqual(expected);
    });

    it('подписи честные: кнопка режима не нажата, подсказки «Сейчас открыт» нет', () => {
        const store = monthStore();
        store.dispatch(showReportFromDate('2026-12-10'));

        expect(viewOf(store)).toMatchObject({ mode: null, isShifted: false });
    });

    it('после листания: от даты по конец показанного периода, листание сброшено', () => {
        const store = monthStore();
        store.dispatch(shiftReportPeriod(-1));
        store.dispatch(showReportFromDate('2026-11-10'));

        expect(filterOf(store)).toEqual({
            mode: RANGE,
            from: '2026-11-10',
            to: '2026-11-30',
        });
        expect(viewOf(store).isShifted).toBe(false);
        // Отложенный запрос стрелок отменён: окно ожидания закрыто.
        expect(store.getState().report.isPeriodRequestScheduled).toBe(false);
    });

    it('«Сохранить фильтр» сохраняет «Диапазон» с этими датами', async () => {
        const store = monthStore();
        store.dispatch(showReportFromDate('2026-12-10'));
        await store.dispatch(saveFilter());

        expect(save).toHaveBeenCalledTimes(1);
        expect(save.mock.calls[0]?.[0]?.filter?.dates).toMatchObject({
            mode: 'custom',
            from: '2026-12-10',
            to: CURRENT.month.to,
        });
    });

    it('открытая панель фильтров получает тот же период в черновик', () => {
        const store = monthStore();
        store.dispatch(openFilterDraft());
        store.dispatch(showReportFromDate('2026-12-10'));

        expect(store.getState().reportFilterDraft.date).toEqual({
            mode: RANGE,
            from: '2026-12-10',
            to: CURRENT.month.to,
        });
    });

    it('дата позже конца показанного периода — диапазон из одного дня', () => {
        const store = makeQuickPeriodStore({
            period: { mode: RANGE, from: '2026-11-01', to: '2026-11-20' },
        });
        store.dispatch(showReportFromDate('2026-11-25'));

        expect(filterOf(store)).toEqual({
            mode: RANGE,
            from: '2026-11-25',
            to: '2026-11-25',
        });
    });

    it('нераспознанная дата — фильтр не меняется', () => {
        const store = monthStore();
        store.dispatch(showReportFromDate('не дата'));

        expect(filterOf(store).mode).toBe(MONTH);
    });
});
