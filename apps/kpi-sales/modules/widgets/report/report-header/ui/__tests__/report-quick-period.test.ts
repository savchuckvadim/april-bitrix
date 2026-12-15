import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EReportDateMode } from '@/modules/entities/report/model/types/report/report-type';
import type { QuickPeriodControls } from '@/modules/feature/report-flow';
import { QUICK_PERIOD_TEXT } from '../../lib/report-header.texts';
import { ReportQuickPeriod } from '../ReportQuickPeriod';

/*
 * Компонента периодов в шапке: «День / Неделя / Месяц», стрелки, подпись
 * и «К текущему» — только когда ушли с периода фильтра.
 */

const noop = () => undefined;

const controls = (overrides: Partial<QuickPeriodControls> = {}): QuickPeriodControls => ({
    isVisible: true,
    mode: EReportDateMode.MONTH,
    label: 'Декабрь 2026',
    inlineLabel: 'декабрь 2026',
    canBack: true,
    canForward: false,
    isShifted: false,
    selectMode: noop,
    shift: noop,
    returnToCurrent: noop,
    ...overrides,
});

const render = (quick: QuickPeriodControls): string =>
    renderToStaticMarkup(createElement(ReportQuickPeriod, { quick }));

describe('ReportQuickPeriod', () => {
    it('режимы по-русски, выбранный отмечен, подпись периода', () => {
        const markup = render(controls());
        expect(markup).toContain('>День<');
        expect(markup).toContain('>Неделя<');
        expect(markup).toContain('>Месяц<');
        expect(markup).toMatch(/aria-checked="true"[^>]*>Месяц</);
        expect(markup).toContain('Декабрь 2026');
    });

    it('на текущем периоде «К текущему» нет', () => {
        expect(render(controls())).not.toContain(QUICK_PERIOD_TEXT.toCurrent);
    });

    it('пролистали — есть «К текущему»', () => {
        const markup = render(
            controls({ label: 'Ноябрь 2026', isShifted: true, canForward: true }),
        );
        expect(markup).toContain(QUICK_PERIOD_TEXT.toCurrent);
        expect(markup).toContain('Ноябрь 2026');
    });

    it('«Диапазон»: ни один режим не выбран, подсказка про стрелки', () => {
        const markup = render(
            controls({ mode: null, label: '1–20 ноября 2026', canForward: true }),
        );
        expect(markup).not.toContain('aria-checked="true"');
        expect(markup).toContain(QUICK_PERIOD_TEXT.rangeHint);
    });
});
