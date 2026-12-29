import { describe, expect, it } from 'vitest';
import { appWidget } from '@/modules/entities/app-widgets/lib/view/app-widget.fixture';
import type { WidgetCatalog } from '@/modules/entities/app-widgets/model';
import {
    changeQuestion,
    hasChange,
    toggleWidget,
    widgetChoices,
    widgetsChange,
} from './portal-widgets.view';

const catalog: WidgetCatalog = {
    placeSections: [],
    places: [
        {
            code: 'CRM_DEAL_DETAIL_TAB',
            name: 'Вкладка в карточке сделки',
            section: 'crm-card',
            missingScope: null,
        },
    ],
    widgets: [
        appWidget(),
        appWidget({
            code: 'report-service',
            product: 'service',
            title: {
                value: 'Отчёт ОС',
                defaultValue: 'Отчёт ОС',
                source: 'default',
            },
            places: { value: [], defaultValue: [], source: 'default' },
        }),
    ],
};
const groups = widgetChoices(catalog);

describe('widgetChoices', () => {
    it('по отделам, место — по-русски, неизвестное — кодом', () => {
        expect(groups.map(group => group.title)).toEqual([
            'Отдел продаж',
            'Отдел сервиса',
        ]);
        expect(groups[0]?.widgets).toEqual([
            {
                code: 'event-sales',
                title: 'ОП Звонки',
                places: 'Вкладка в карточке сделки, TASK_VIEW_TAB',
            },
        ]);
        expect(groups[1]?.widgets[0]?.places).toBe('мест встройки нет');
    });
});

describe('toggleWidget', () => {
    it('порядок — как в справочнике, а не как нажимали', () => {
        const first = toggleWidget(groups, [], 'report-service', true);
        expect(toggleWidget(groups, first, 'event-sales', true)).toEqual([
            'event-sales',
            'report-service',
        ]);
    });

    it('незнакомый код из настройки не теряется', () => {
        expect(
            toggleWidget(
                groups,
                ['new-one', 'event-sales'],
                'event-sales',
                false,
            ),
        ).toEqual(['new-one']);
    });
});

describe('изменения списка', () => {
    it('порядок не считается изменением', () => {
        expect(hasChange(widgetsChange(['a', 'b'], ['b', 'a']))).toBe(false);
        expect(widgetsChange(['a', 'b'], ['b', 'c'])).toEqual({
            added: ['c'],
            removed: ['a'],
        });
    });

    it('вопрос называет виджеты по-русски: что появится и что снимется', () => {
        const text = changeQuestion(
            widgetsChange(['report-service'], ['event-sales']),
            groups,
        );
        expect(text).toContain('появятся: «ОП Звонки»');
        expect(text).toContain('Будут сняты: «Отчёт ОС».');
        expect(text).not.toContain('event-sales');
    });

    it('только сняли — про появление ни слова', () => {
        expect(changeQuestion(widgetsChange(['event-sales'], []), groups)).toBe(
            'Будут сняты: «ОП Звонки».',
        );
    });
});
