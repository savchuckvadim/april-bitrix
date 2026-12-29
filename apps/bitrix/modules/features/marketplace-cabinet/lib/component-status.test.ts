import { describe, expect, it } from 'vitest';
import { componentGroups, type TitledComponent } from './component-status';

const component = (patch: Partial<TitledComponent> = {}): TitledComponent => ({
    productCode: 'sales',
    componentType: 'placement',
    componentCode: 'event-sales@CRM_DEAL_DETAIL_TAB',
    status: 'installed',
    title: 'ОП Звонки — Вкладка в карточке сделки',
    ...patch,
});

const rows = (...components: TitledComponent[]) =>
    componentGroups(components).flatMap(group => group.rows);

describe('componentGroups', () => {
    it('название — для человека, код в списке не виден', () => {
        expect(rows(component())).toEqual([
            {
                key: 'sales:placement:event-sales@CRM_DEAL_DETAIL_TAB',
                title: 'ОП Звонки — Вкладка в карточке сделки',
                tone: 'done',
                label: 'установлено',
            },
        ]);
    });

    it('внутренние шаги установки не показываем, пустых групп нет', () => {
        expect(
            componentGroups([
                component({ componentType: 'pbx_entities', title: null }),
            ]),
        ).toEqual([]);
    });

    it('прежний бэк названий не присылает — остаётся код', () => {
        expect(rows(component({ title: undefined }))[0]?.title).toBe(
            'event-sales@CRM_DEAL_DETAIL_TAB',
        );
        expect(
            rows(
                component({
                    componentType: 'pbx_entities',
                    componentCode: '',
                    title: undefined,
                }),
            )[0]?.title,
        ).toBe('sales');
    });

    it('виджет снят при переустановке — видно почему', () => {
        expect(
            rows(
                component({
                    status: 'pending',
                    reasonCode: 'app_reinstalled',
                }),
            )[0],
        ).toMatchObject({
            tone: 'waiting',
            label: 'снят при переустановке приложения',
        });
    });

    it('незнакомая причина не попадает на экран кодом', () => {
        expect(
            rows(component({ status: 'skipped', reasonCode: 'some_code' }))[0]
                ?.label,
        ).toBe('пропущено');
        expect(
            rows(component({ status: 'pending', reasonCode: 'some_code' }))[0]
                ?.label,
        ).toBe('ожидает');
    });

    it('группы идут по порядку: виджеты, данные, сценарии', () => {
        expect(
            componentGroups([
                component({
                    componentType: 'smart_scenario',
                    title: 'Сценарий',
                }),
                component({ componentType: 'pbx_entities', title: 'Поля' }),
                component(),
            ]).map(group => group.type),
        ).toEqual(['placement', 'pbx_entities', 'smart_scenario']);
    });
});
