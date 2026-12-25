import { describe, expect, it } from 'vitest';
import { settingsOutsideWidgetsPage } from './index';

const keys = (items: readonly { key: string }[]) => items.map((item) => item.key);

describe('settingsOutsideWidgetsPage: что из группы «Виджеты» остаётся в настройках', () => {
    it('поля виджетов уходят на страницу виджетов, остальное остаётся', () => {
        const items = [
            { key: 'MARKETPLACE_WIDGET_TITLE_EVENT_SALES' },
            { key: 'MARKETPLACE_WIDGET_PLACES_EVENT_SALES' },
            { key: 'MARKETPLACE_WIDGET_URL_EVENT_SALES' },
            { key: 'REPORT_SALES_PUBLIC_URL' },
        ];
        expect(keys(settingsOutsideWidgetsPage(items))).toEqual(['REPORT_SALES_PUBLIC_URL']);
    });

    it('настройка с похожим именем, но не поле виджета, не теряется', () => {
        const items = [{ key: 'MARKETPLACE_WIDGET_ROUTER_URL' }, { key: 'MARKETPLACE_API_PUBLIC_URL' }];
        expect(keys(settingsOutsideWidgetsPage(items))).toEqual([
            'MARKETPLACE_WIDGET_ROUTER_URL',
            'MARKETPLACE_API_PUBLIC_URL',
        ]);
    });

    it('в группе только поля виджетов — список пуст', () => {
        expect(settingsOutsideWidgetsPage([{ key: 'MARKETPLACE_WIDGET_URL_KONSTRUCTOR' }])).toEqual([]);
    });
});
