import { describe, expect, it } from 'vitest';
import {
    EReportDateMode,
    type ReportPeriod,
} from '@/modules/entities/report/model/types/report/report-type';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { buildQuickPeriodView } from '../quick-period-view.util';
import { getReportDataNeeds } from '../report-data-needs.util';

/*
 * Вид компоненты периодов в шапке: видна только при включённой настройке
 * портала и на вкладках, где период управляет данными; подпись, стрелки и
 * «К текущему».
 */

/** Вторник, 15 декабря 2026. */
const TODAY = new Date(2026, 11, 15, 12, 0, 0);

const MONTH_NOW: ReportPeriod = {
    mode: EReportDateMode.MONTH,
    from: '2026-12-01',
    to: '2026-12-31',
};
const NOVEMBER: ReportPeriod = {
    mode: EReportDateMode.MONTH,
    from: '2026-11-01',
    to: '2026-11-30',
    anchor: '2026-11-01',
};
const RANGE: ReportPeriod = {
    mode: EReportDateMode.RANGE,
    from: '2026-11-01',
    to: '2026-11-20',
};

const view = (overrides: Partial<Parameters<typeof buildQuickPeriodView>[0]> = {}) =>
    buildQuickPeriodView({
        enabled: true,
        needs: getReportDataNeeds(EReportType.All),
        shown: MONTH_NOW,
        filter: MONTH_NOW,
        today: TODAY,
        ...overrides,
    });

describe('buildQuickPeriodView — видимость', () => {
    it('флаг портала выключен — компоненты в шапке нет (на любой вкладке)', () => {
        expect(view({ enabled: false }).isVisible).toBe(false);
        expect(
            view({ enabled: false, needs: getReportDataNeeds(EReportType.CALLINGS) })
                .isVisible,
        ).toBe(false);
    });

    it('флаг включён — есть на вкладках с событиями или звонками', () => {
        expect(view().isVisible).toBe(true);
        expect(
            view({ needs: getReportDataNeeds(EReportType.CALLINGS) }).isVisible,
        ).toBe(true);
    });

    it('флаг включён, вкладка со своими запросами («Дайджест») — нет', () => {
        expect(
            view({ needs: getReportDataNeeds(EReportType.DIGEST) }).isVisible,
        ).toBe(false);
    });
});

describe('buildQuickPeriodView — подпись, стрелки, «К текущему»', () => {
    it('текущий месяц: «Декабрь 2026», назад можно, вперёд нельзя, «К текущему» нет', () => {
        expect(view()).toMatchObject({
            mode: EReportDateMode.MONTH,
            label: 'Декабрь 2026',
            canBack: true,
            canForward: false,
            isShifted: false,
        });
    });

    it('пролистали на ноябрь: «К текущему» и вперёд можно', () => {
        expect(view({ shown: NOVEMBER })).toMatchObject({
            label: 'Ноябрь 2026',
            inlineLabel: 'ноябрь 2026',
            canForward: true,
            isShifted: true,
        });
    });

    it('«Диапазон»: режим не выбран, подпись — даты, стрелки активны', () => {
        expect(view({ shown: RANGE, filter: RANGE })).toMatchObject({
            mode: null,
            label: '1–20 ноября 2026',
            canBack: true,
            canForward: true,
            isShifted: false,
        });
    });
});
