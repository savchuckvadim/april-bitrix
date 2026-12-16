import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PortalViewIndicator } from '@/modules/feature/portal-view';
import { REPORT_TABLE_VIEW_DEFAULTS } from '@/modules/feature/report-table-view/consts/report-table-view.consts';
import { defaultIndicatorLabeler } from '@/modules/shared/lib/indicator-labels';
import { MY_TABLE_TEXT } from '../../consts/report-settings-my-table.texts';
import { TABLE_VIEW_TEXT } from '../../consts/report-settings-table-view.texts';
import {
    myTableGroupViews,
    portalShowsPlanColumns,
} from '../../lib/report-settings-my-table';
import { ReportSettingsColumnFillCard } from '../ReportSettingsColumnFillCard';
import { ReportSettingsColumnIconsCard } from '../ReportSettingsColumnIconsCard';
import { ReportSettingsTableHeaderCard } from '../ReportSettingsTableHeaderCard';

/*
 * «Моя таблица» — личный вид таблиц отчёта: показатели портала по группам
 * с иконкой по типу и отметкой заливки; подписи по-русски, без кодов
 * колонок и значений настроек.
 */

const noop = () => undefined;

const INDICATORS: PortalViewIndicator[] = [
    {
        key: 'ev:call_done',
        group: 'events',
        name: 'Звонок совершен',
        factKey: null,
    },
    {
        key: 'ev:presentation_plan',
        group: 'events',
        name: 'Презентация запланирована',
        factKey: null,
    },
    {
        key: 'call:30',
        group: 'callings',
        name: 'Звонки > 30 сек',
        factKey: null,
    },
    {
        key: 'plan:calls_done',
        group: 'plans',
        name: 'План: Звонок',
        factKey: 'ev:call_done',
    },
];

/** Только текст разметки — то, что видит человек (теги и атрибуты убраны). */
const visibleText = (markup: string): string => markup.replace(/<[^>]*>/g, ' ');

const CODES = [
    'ev:',
    'call:',
    'plan:',
    'call_done',
    'icons',
    'short',
    'full',
    'scheduled',
];

describe('myTableGroupViews', () => {
    it('группы по порядку, иконка по типу, своя иконка и заливка из настроек', () => {
        const groups = myTableGroupViews(
            INDICATORS,
            {
                ...REPORT_TABLE_VIEW_DEFAULTS,
                icons: { 'ev:call_done': 'target' },
                filled: ['call:30'],
            },
            defaultIndicatorLabeler,
            true,
        );
        expect(groups.map(group => group.group)).toEqual([
            'events',
            'callings',
            'plans',
        ]);
        expect(groups[0]?.columns[0]).toEqual({
            key: 'ev:call_done',
            name: 'Звонок совершен',
            defaultIcon: 'call',
            ownIcon: 'target',
            filled: false,
        });
        expect(groups[1]?.columns[0]?.filled).toBe(true);
        expect(groups[2]?.columns[0]?.defaultIcon).toBe('target');
    });

    it('портал не выводит колонки планов — группы «Колонки планов» нет', () => {
        const groups = myTableGroupViews(
            INDICATORS,
            REPORT_TABLE_VIEW_DEFAULTS,
            defaultIndicatorLabeler,
            false,
        );
        expect(groups.map(group => group.group)).toEqual([
            'events',
            'callings',
        ]);
    });

    it('план портала выводит хотя бы одна вкладка', () => {
        const off = {
            plansEvents: false,
            plansMerged: false,
            plansCallings: false,
        };
        expect(portalShowsPlanColumns(off)).toBe(false);
        expect(portalShowsPlanColumns({ ...off, plansMerged: true })).toBe(
            true,
        );
    });
});

describe('карточки раздела', () => {
    const groups = myTableGroupViews(
        INDICATORS,
        REPORT_TABLE_VIEW_DEFAULTS,
        defaultIndicatorLabeler,
        true,
    );

    const headerCard = (ownView: boolean): string =>
        renderToStaticMarkup(
            createElement(ReportSettingsTableHeaderCard, {
                mode: 'full',
                groups: false,
                portal: { headerMode: 'icons', groups: true },
                ownView,
                onModeChange: noop,
                onGroupsChange: noop,
                onReset: noop,
            }),
        );

    it('шапка: три варианта словами и выключатель «Группы колонок»', () => {
        const markup = headerCard(false);
        expect(markup).toContain('Полные названия');
        expect(markup).toContain('Короткие названия');
        expect(markup).toContain('Иконки');
        expect(markup).toContain(TABLE_VIEW_TEXT.groupsLabel);
        expect(markup).toContain('role="switch"');
        for (const code of CODES)
            expect(visibleText(markup)).not.toContain(code);
    });

    it('свой вид не выбран — подпись «вид портала» словами, без кнопки сброса', () => {
        const markup = headerCard(false);
        expect(markup).toContain(
            TABLE_VIEW_TEXT.my.portalView('Иконки, с группами колонок'),
        );
        expect(markup).not.toContain(TABLE_VIEW_TEXT.my.reset);
    });

    it('свой вид выбран — кнопка «Как у портала»', () => {
        const markup = headerCard(true);
        expect(markup).toContain(TABLE_VIEW_TEXT.my.reset);
        expect(markup).toContain(
            TABLE_VIEW_TEXT.my.ownView('Иконки, с группами колонок'),
        );
    });

    it('иконки: названия показателей и «по типу», пометка, что иконки видны в режиме «Иконки»', () => {
        const markup = renderToStaticMarkup(
            createElement(ReportSettingsColumnIconsCard, {
                groups,
                iconsShown: false,
                onChange: noop,
            }),
        );
        expect(markup).toContain('Звонок совершен');
        expect(markup).toContain(MY_TABLE_TEXT.icons.onlyInIconsMode);
        expect(markup).toContain(MY_TABLE_TEXT.groups.plans);
        for (const code of CODES)
            expect(visibleText(markup)).not.toContain(code);
    });

    it('заливка: чипы показателей, ничего не подсвечено — пояснение', () => {
        const markup = renderToStaticMarkup(
            createElement(ReportSettingsColumnFillCard, {
                groups,
                onChange: noop,
            }),
        );
        expect(markup).toContain('Звонки &gt; 30 сек');
        expect(markup).toContain(MY_TABLE_TEXT.fill.noneSelected);
        expect(markup).toContain('aria-pressed="false"');
        for (const code of CODES)
            expect(visibleText(markup)).not.toContain(code);
    });

    it('нет каталога — пояснение вместо списка', () => {
        const markup = renderToStaticMarkup(
            createElement(ReportSettingsColumnFillCard, {
                groups: [],
                onChange: noop,
            }),
        );
        expect(markup).toContain(MY_TABLE_TEXT.noCatalog);
    });
});
