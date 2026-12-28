import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_COLUMNS_TEXT as T } from '../../consts/report-settings-default-columns.texts';
import type { DefaultColumnRowView } from '../../lib/report-settings-default-columns';
import { ReportSettingsDefaultColumnsCard } from '../ReportSettingsDefaultColumnsCard';

/* Карточка «Колонки по умолчанию»: словами, без кодов; дата «применено всем». */

const noop = () => undefined;
const ACTIONS = { setShown: noop, showAll: noop, applyToAll: noop };

const row = (code: string, name: string, shown: boolean): DefaultColumnRowView => ({
    code,
    name,
    shown,
    locked: false,
});

const render = (rows: DefaultColumnRowView[], appliedAt: string | null = null) =>
    renderToStaticMarkup(
        createElement(ReportSettingsDefaultColumnsCard, {
            rows,
            actions: ACTIONS,
            appliedAt,
            saving: false,
        }),
    );
const visibleText = (markup: string): string => markup.replace(/<[^>]*>/g, ' ');

describe('ReportSettingsDefaultColumnsCard', () => {
    it('часть колонок скрыта — сколько показано, обе кнопки и дата', () => {
        const markup = render(
            [row('call_done', 'Звонок', true), row('call_plan', 'План', false)],
            '2026-12-28T10:40:00.000Z',
        );
        expect(markup).toContain(T.someShown(1, 2));
        expect(markup).toContain(T.applyToAll);
        expect(markup).toContain(T.showAll);
        expect(markup).toContain('28.12.2026');
        expect(visibleText(markup)).not.toContain('call_done');
    });

    it('показаны все — новый показатель появится сам', () => {
        expect(render([row('call_done', 'Звонок', true)])).toContain(T.allShown);
    });

    it('каталог не прочитан — пояснение вместо списка и кнопок', () => {
        const markup = render([]);
        expect(markup).not.toContain(T.applyToAll);
        expect(markup).not.toContain(T.allShown);
    });
});
