import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { REPORT_SETTINGS_TEXT } from '../../consts/report-settings.texts';
import { ReportSettingsDecisionCallsCard } from '../ReportSettingsDecisionCallsCard';

/*
 * Карточка «Звонки по решению»: один переключатель с подписью и две строки
 * пояснения. Тексты — по-русски, без кодов.
 */

const T = REPORT_SETTINGS_TEXT.decisionCalls;

const card = (enabled: boolean): string =>
    renderToStaticMarkup(
        createElement(ReportSettingsDecisionCallsCard, { enabled, onChange: () => undefined }),
    );

describe('ReportSettingsDecisionCallsCard', () => {
    it('заголовок, подпись переключателя и обе подсказки', () => {
        const markup = card(false);
        expect(markup).toContain(T.title);
        expect(markup).toContain(T.switchLabel);
        expect(markup).toContain(T.note);
        expect(markup).toContain(T.columns);
        expect(markup.split('role="switch"').length - 1).toBe(1);
    });

    it('переключатель отражает состояние', () => {
        expect(card(true)).toContain('aria-checked="true"');
        expect(card(false)).toContain('aria-checked="false"');
    });

    it('в текстах нет кодов показателей и настройки', () => {
        const text = card(true).replace(/\s(?:id|for)="[^"]*"/g, '');
        for (const code of ['call_in_progress', 'decision', 'decisionCallsEnabled']) {
            expect(text).not.toContain(code);
        }
    });
});
