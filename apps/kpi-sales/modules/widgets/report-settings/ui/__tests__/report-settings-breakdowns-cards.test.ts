import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BREAKDOWNS_TEXT } from '../../consts/report-settings-breakdowns.texts';
import { ReportSettingsClientTypeSplitCard } from '../ReportSettingsClientTypeSplitCard';
import { ReportSettingsTagColumnsCard } from '../ReportSettingsTagColumnsCard';
import { ReportSettingsTasksOverdueCard } from '../ReportSettingsTasksOverdueCard';

/*
 * Карточки «Просрочено по задачам», «Подколонки по признакам» и «Разрез по
 * типу клиента»: заголовки, пояснения и подписи — по-русски, без кодов.
 */

const noop = () => undefined;

/** Текст разметки без служебных атрибутов (id, for, value — не текст для людей). */
const visibleText = (markup: string): string =>
    markup.replace(/\s(?:id|for|value|aria-controls|data-[a-z-]+)="[^"]*"/g, '');

const CODES = ['tasks_overdue', 'taken_to_work', 'call_done', '__tag__', '__ct__'];

describe('ReportSettingsTasksOverdueCard', () => {
    it('заголовок, переключатель и обе подсказки, без кодов', () => {
        const T = BREAKDOWNS_TEXT.tasksOverdue;
        const markup = renderToStaticMarkup(
            createElement(ReportSettingsTasksOverdueCard, { enabled: true, onChange: noop }),
        );
        expect(markup).toContain(T.title);
        expect(markup).toContain(T.switchLabel);
        expect(markup).toContain(T.note);
        expect(markup).toContain(T.columns);
        expect(markup).toContain('aria-checked="true"');
        for (const code of CODES) expect(visibleText(markup)).not.toContain(code);
    });
});

describe('ReportSettingsTagColumnsCard', () => {
    const T = BREAKDOWNS_TEXT.tagColumns;
    const card = (rows: Parameters<typeof ReportSettingsTagColumnsCard>[0]['rows']) =>
        renderToStaticMarkup(
            createElement(ReportSettingsTagColumnsCard, {
                rows,
                canAdd: true,
                onAdd: noop,
                onRemove: noop,
                onTagChange: noop,
                onIndicatorChange: noop,
            }),
        );

    it('без признаков — пояснение и «подколонок нет»', () => {
        const markup = card([]);
        expect(markup).toContain(T.title);
        expect(markup).toContain(T.empty);
        expect(markup).toContain(T.add);
    });

    it('строка признака: показатели названиями, без кодов; без отметок — пояснение', () => {
        const markup = card([
            {
                tag: 'taken_to_work',
                title: 'Взят в работу',
                tagOptions: [{ value: 'taken_to_work', label: 'Взят в работу' }],
                indicators: [
                    { code: 'call_done', name: 'Звонок', selected: false },
                    { code: 'presentation_done', name: 'Презентация', selected: false },
                ],
            },
        ]);
        expect(markup).toContain('Звонок');
        expect(markup).toContain('Презентация');
        expect(markup).toContain(T.noIndicators);
        for (const code of CODES) expect(visibleText(markup)).not.toContain(code);
    });
});

describe('ReportSettingsClientTypeSplitCard', () => {
    it('пояснение «бюджет / коммерсы / прочие», подсказка и варианты названиями', () => {
        const T = BREAKDOWNS_TEXT.clientTypeSplit;
        const markup = renderToStaticMarkup(
            createElement(ReportSettingsClientTypeSplitCard, {
                choices: [
                    { code: 'call_done', name: 'Звонок', selected: true },
                    {
                        code: 'call_done__tag__taken_to_work',
                        name: 'Звонок в т. ч. Взят в работу',
                        selected: false,
                    },
                ],
                onChange: noop,
                commerceMerge: false,
                onCommerceMergeChange: noop,
            }),
        );
        expect(markup).toContain(T.title);
        expect(markup).toContain('бюджет / коммерсы / прочие');
        expect(markup).toContain(T.commerceMergeLabel);
        expect(markup).toContain('aria-checked="false"');
        expect(markup).toContain(T.hint);
        expect(markup).toContain('Звонок в т. ч. Взят в работу');
        expect(markup).toContain('aria-pressed="true"');
        for (const code of CODES) expect(visibleText(markup)).not.toContain(code);
    });
});
