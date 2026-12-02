import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CallViewSettings } from '@/modules/entities/call-view';
import { REPORT_SETTINGS_CALL_VIEW_TEXT as T } from '../../consts/report-settings-call-view.texts';
import { REPORT_SETTINGS_TEXT } from '../../consts/report-settings.texts';
import { ReportSettingsCallViewSection } from '../ReportSettingsCallViewSection';

/*
 * Раздел «Вид разбора звонка»: шесть настроек с подсказками; при
 * «только руководителям» — пометка, где руководитель увидит рекомендации.
 * Старый сервер — только пометка, без переключателей.
 */

const CALL_VIEW: CallViewSettings = {
    mode: 'full',
    hideScores: true,
    hideBase: false,
    hideChecklists: false,
    recommendations: 'all',
    summaryNumber: true,
};

const section = (callView: CallViewSettings | null): string =>
    renderToStaticMarkup(
        createElement(ReportSettingsCallViewSection, { callView, onChange: () => undefined }),
    );

const count = (markup: string, part: string): number => markup.split(part).length - 1;

describe('ReportSettingsCallViewSection — старый сервер', () => {
    it('заголовок раздела и пометка, переключателей нет', () => {
        const markup = section(null);
        expect(markup).toContain(REPORT_SETTINGS_TEXT.sections.callView.title);
        expect(markup).toContain(T.oldServer);
        expect(markup).not.toContain('role="switch"');
        expect(markup).not.toContain('role="radiogroup"');
        expect(markup).not.toContain(T.hideScores.label);
    });
});

describe('ReportSettingsCallViewSection — настройки есть', () => {
    it('шесть настроек: два выбора и четыре переключателя, у каждой подсказка', () => {
        const markup = section(CALL_VIEW);
        expect(count(markup, 'role="radiogroup"')).toBe(2);
        expect(count(markup, 'role="switch"')).toBe(4);
        for (const text of [
            T.mode,
            T.recommendations,
            T.hideScores,
            T.hideBase,
            T.hideChecklists,
            T.summaryNumber,
        ]) {
            expect(markup).toContain(text.label);
            expect(markup).toContain(text.hint);
        }
        expect(markup).not.toContain(T.oldServer);
    });

    it('варианты раскладки и рекомендаций — словами', () => {
        const markup = section(CALL_VIEW);
        for (const label of [
            'Полный',
            'От цели',
            'Всем',
            'Только руководителям',
            'Никому',
        ]) {
            expect(markup).toContain(label);
        }
    });

    it('переключатели отражают настройки: «Скрыть оценки» включён', () => {
        const markup = section(CALL_VIEW);
        expect(markup).toMatch(
            /id="report-settings-call-view-hideScores"[^>]*aria-checked="true"|aria-checked="true"[^>]*id="report-settings-call-view-hideScores"/,
        );
        expect(markup).toMatch(
            /id="report-settings-call-view-hideBase"[^>]*aria-checked="false"|aria-checked="false"[^>]*id="report-settings-call-view-hideBase"/,
        );
    });

    it('«Всем» — без пометки про руководителей', () => {
        expect(section(CALL_VIEW)).not.toContain(T.recommendations.leadersHint);
    });

    it('«Только руководителям» — пометка, где руководитель увидит рекомендации', () => {
        expect(section({ ...CALL_VIEW, recommendations: 'leaders' })).toContain(
            T.recommendations.leadersHint,
        );
    });

    it('«Хвост» и «5К» написаны одинаково в подписи и подсказке', () => {
        for (const name of ['«Хвост»', '«5К»']) {
            expect(T.hideChecklists.label).toContain(name);
            expect(T.hideChecklists.hint).toContain(name);
        }
        expect(section(CALL_VIEW)).toContain('Скрыть «Хвост» и «5К»');
    });
});
