import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { REPORT_SETTINGS_TEXT } from '../../consts/report-settings.texts';
import { ReportSettingsDueCard } from '../ReportSettingsDueCard';

/*
 * Карточка «Показатели „К исполнению“»: один переключатель с подписью и две
 * строки пояснения — что считается и где появятся колонки. Тексты —
 * по-русски, без кодов.
 */

const T = REPORT_SETTINGS_TEXT.due;

const card = (enabled: boolean): string =>
    renderToStaticMarkup(
        createElement(ReportSettingsDueCard, { enabled, onChange: () => undefined }),
    );

const count = (markup: string, part: string): number => markup.split(part).length - 1;

describe('ReportSettingsDueCard', () => {
    it('заголовок, подпись переключателя и обе подсказки', () => {
        const markup = card(false);
        expect(markup).toContain(T.title);
        expect(markup).toContain(T.switchLabel);
        expect(markup).toContain(T.note);
        expect(markup).toContain(T.columns);
        expect(count(markup, 'role="switch"')).toBe(1);
    });

    it('переключатель отражает состояние', () => {
        expect(card(true)).toContain('aria-checked="true"');
        expect(card(false)).toContain('aria-checked="false"');
    });

    it('в текстах нет кодов показателей и настройки', () => {
        // id и for — служебные атрибуты связи подписи с переключателем, не текст.
        const text = card(true).replace(/\s(?:id|for)="[^"]*"/g, '');
        for (const code of ['_due', 'result_communication', 'dueEnabled']) {
            expect(text).not.toContain(code);
        }
    });
});
