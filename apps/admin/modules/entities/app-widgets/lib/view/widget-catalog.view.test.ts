import { describe, expect, it } from 'vitest';
import type { WidgetCatalog } from '../../model';
import { appWidget } from './app-widget.fixture';
import { replaceWidget, widgetGroups } from './widget-catalog.view';

const sales = appWidget();
const service = appWidget({ code: 'event-service', product: 'service' });
const konstructor = appWidget({ code: 'konstructor' });

describe('widgetGroups', () => {
    it('сначала продажи, потом сервис; внутри — порядок сервера', () => {
        expect(widgetGroups([service, sales, konstructor])).toEqual([
            { title: 'Отдел продаж', widgets: [sales, konstructor] },
            { title: 'Отдел сервиса', widgets: [service] },
        ]);
    });

    it('отдел без виджетов не показывается', () => {
        expect(widgetGroups([service]).map(group => group.title)).toEqual([
            'Отдел сервиса',
        ]);
        expect(widgetGroups([])).toEqual([]);
    });
});

describe('replaceWidget', () => {
    it('меняется только сохранённый виджет, соседние — те же объекты', () => {
        const catalog: WidgetCatalog = {
            widgets: [sales, service],
            placeSections: [],
            places: [],
        };
        const saved = appWidget({ updatedBy: 'admin' });

        const next = replaceWidget(catalog, saved);

        expect(next.widgets[0]).toBe(saved);
        expect(next.widgets[1]).toBe(service);
        expect(catalog.widgets[0]).toBe(sales);
    });
});
