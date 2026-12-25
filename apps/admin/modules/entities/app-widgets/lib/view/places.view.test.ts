import { describe, expect, it } from 'vitest';
import type { WidgetCatalog } from '../../model';
import {
    customPlaceCode,
    filterPlaceGroups,
    placeGroups,
    placeOption,
    placeTitle,
    scopeWarnings,
    togglePlace,
    type PlaceGroup,
} from './places.view';

const catalog: Pick<WidgetCatalog, 'places' | 'placeSections'> = {
    placeSections: [
        { code: 'crm-card', title: 'Карточки CRM' },
        { code: 'tasks', title: 'Задачи' },
        { code: 'chats', title: 'Чаты' },
        { code: 'groups', title: 'Группы' },
    ],
    places: [
        {
            code: 'TASK_VIEW_TAB',
            name: 'Вкладка в задаче',
            section: 'tasks',
            missingScope: null,
        },
        {
            code: 'CRM_DEAL_DETAIL_TAB',
            name: 'Вкладка в карточке сделки',
            section: 'crm-card',
            missingScope: null,
        },
        {
            code: 'CRM_LEAD_DETAIL_TAB',
            name: 'Вкладка в карточке лида',
            section: 'crm-card',
            missingScope: null,
        },
        {
            code: 'SONET_GROUP_DETAIL_TAB',
            name: 'Вкладка в рабочей группе',
            section: 'groups',
            missingScope: 'sonet_group',
        },
        {
            code: 'SONET_GROUP_TOOLBAR',
            name: 'Кнопка «Ещё» в рабочей группе',
            section: 'groups',
            missingScope: 'sonet_group',
        },
    ],
};
const SMART = 'CRM_DYNAMIC_183_DETAIL_TAB';

const layout = (groups: readonly PlaceGroup[]) =>
    groups.map(({ title, places }) => [title, places.map(({ code }) => code)]);
const codes = (groups: readonly PlaceGroup[]) =>
    groups.flatMap(({ places }) => places.map(({ code }) => code));

describe('placeGroups', () => {
    it('рекомендуемые первыми, в своём разделе не повторяются', () => {
        expect(
            layout(placeGroups(catalog, ['CRM_DEAL_DETAIL_TAB'], [])),
        ).toEqual([
            ['Рекомендуемые', ['CRM_DEAL_DETAIL_TAB']],
            ['Карточки CRM', ['CRM_LEAD_DETAIL_TAB']],
            ['Задачи', ['TASK_VIEW_TAB']],
            ['Группы', ['SONET_GROUP_DETAIL_TAB', 'SONET_GROUP_TOOLBAR']],
        ]);
    });

    it('раздел, у которого всё ушло в рекомендуемые, не показывается', () => {
        const groups = placeGroups(catalog, ['TASK_VIEW_TAB'], []);

        expect(groups.map(({ title }) => title)).not.toContain('Задачи');
    });

    it('рекомендуемое место не из справочника — без названия', () => {
        expect(placeGroups(catalog, [SMART], [])[0]?.places).toEqual([
            { code: SMART, name: null, missingScope: null },
        ]);
    });

    it('выбранное не из справочника — последней группой, без повторов', () => {
        const groups = placeGroups(catalog, [], ['TASK_VIEW_TAB', SMART]);

        expect(layout(groups).at(-1)).toEqual(['Добавлены по коду', [SMART]]);
        expect(codes(placeGroups(catalog, [SMART], [SMART]))).toHaveLength(6);
    });

    it('каждое место — ровно один раз', () => {
        const all = codes(
            placeGroups(
                catalog,
                ['TASK_VIEW_TAB', 'TASK_VIEW_TAB', SMART],
                ['TASK_VIEW_TAB', SMART, 'CRM_DYNAMIC_7_DETAIL_TAB'],
            ),
        );

        expect(new Set(all).size).toBe(all.length);
        expect(all).toHaveLength(7);
    });
});

describe('filterPlaceGroups', () => {
    const groups = placeGroups(catalog, ['CRM_DEAL_DETAIL_TAB'], []);

    it('пустой поиск — весь список', () => {
        expect(filterPlaceGroups(groups, '  ')).toEqual(groups);
    });

    it('по русскому названию: слова вразбивку, регистр и «ё» не важны', () => {
        expect(codes(filterPlaceGroups(groups, 'ВКЛАДКА сделк'))).toEqual([
            'CRM_DEAL_DETAIL_TAB',
        ]);
        expect(codes(filterPlaceGroups(groups, 'еще'))).toEqual([
            'SONET_GROUP_TOOLBAR',
        ]);
    });

    it('по коду, пустые группы убираются', () => {
        expect(layout(filterPlaceGroups(groups, 'crm_lead'))).toEqual([
            ['Карточки CRM', ['CRM_LEAD_DETAIL_TAB']],
        ]);
    });

    it('ничего не нашлось — пусто', () => {
        expect(filterPlaceGroups(groups, 'склад')).toEqual([]);
    });
});

describe('customPlaceCode', () => {
    const groups = placeGroups(catalog, [], []);

    it('код не из списка — заглавными и без пробелов по краям', () => {
        expect(customPlaceCode(groups, ` ${SMART.toLowerCase()} `)).toBe(SMART);
    });

    it('код уже есть в списке — добавлять нечего', () => {
        expect(customPlaceCode(groups, 'task_view_tab')).toBeNull();
        expect(
            customPlaceCode(placeGroups(catalog, [], [SMART]), SMART),
        ).toBeNull();
    });

    it.each(['', 'сделка', '183_TAB', 'CRM DEAL', 'CRM-DEAL', '_TAB'])(
        '«%s» на код не похоже',
        query => {
            expect(customPlaceCode(groups, query)).toBeNull();
        },
    );
});

describe('togglePlace', () => {
    it('добавляет в конец и убирает, исходный список не меняет', () => {
        const selected = ['A', 'B'];

        expect(togglePlace(selected, 'C')).toEqual(['A', 'B', 'C']);
        expect(togglePlace(selected, 'A')).toEqual(['B']);
        expect(selected).toEqual(['A', 'B']);
    });
});

describe('placeTitle', () => {
    it('название, а у места не из справочника — код', () => {
        expect(placeTitle(placeOption(catalog, 'TASK_VIEW_TAB'))).toBe(
            'Вкладка в задаче',
        );
        expect(placeTitle(placeOption(catalog, SMART))).toBe(SMART);
    });
});

describe('scopeWarnings', () => {
    const options = (...selected: string[]) =>
        selected.map(code => placeOption(catalog, code));

    it('права есть или место не из справочника — без предупреждений', () => {
        expect(scopeWarnings(options('TASK_VIEW_TAB', SMART))).toEqual([]);
    });

    it('одно предупреждение на право, с названиями всех мест', () => {
        const warnings = scopeWarnings(
            options(
                'SONET_GROUP_DETAIL_TAB',
                'TASK_VIEW_TAB',
                'SONET_GROUP_TOOLBAR',
            ),
        );

        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('sonet_group');
        expect(warnings[0]).toContain('«Вкладка в рабочей группе»');
        expect(warnings[0]).toContain('«Кнопка «Ещё» в рабочей группе»');
        expect(warnings[0]).not.toContain('«Вкладка в задаче»');
    });
});
