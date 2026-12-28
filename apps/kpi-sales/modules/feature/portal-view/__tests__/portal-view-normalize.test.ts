import { describe, expect, it } from 'vitest';
import {
    normalizePortalViewResponse,
    safeSupportUrl,
} from '../lib/portal-view-normalize';

const FULL = {
    view: {
        tabsHidden: ['digest', 'finance'],
        chartsEnabled: false,
        badgesMain: ['b1', 'm1'],
        labels: {
            'ev:presentation_plan': 'Назначенная презентация',
            'plan:calls_over_30s': 'План',
        },
        plansEvents: true,
        plansMerged: false,
        plansCallings: true,
        airtimeMerged: true,
        planColumnsHidden: ['sales_count'],
        dueEnabled: true,
        decisionCallsEnabled: false,
        tasksOverdueEnabled: true,
        takenToWorkEnabled: false,
        takenToWorkCommerceTypes: ['commerc', 'ip', 'fiz', 'layer'],
        sentToDecisionEnabled: false,
        tagColumns: [{ tag: 'taken_to_work', indicators: ['call_done'] }],
        clientTypeSplit: ['call_done__tag__taken_to_work'],
        tableGroups: true,
        tableHeaderMode: 'icons',
        defaultColumns: ['call_done', 'presentation_done'],
        columnsForAllAt: '2026-12-28T10:40:00.000Z',
        updatedBy: 'Иванов Иван',
        updatedAt: '2026-11-20T09:30:00.000Z',
    },
    canEdit: true,
    canEditTableView: true,
    supportUrl: 'https://t.me/support',
    options: {
        tabs: [
            { code: 'events', name: 'События', common: true },
            { code: 'call_reviews', name: 'Разборы звонков', common: false },
        ],
        badges: [
            {
                id: 'b1',
                title: 'Презентация',
                hint: 'Была ли презентация',
                group: 'general',
                callTypes: [],
                mainByDefault: true,
            },
            {
                id: 'm1',
                title: 'Выявил потребность',
                hint: null,
                group: 'methodology',
                callTypes: ['presentation', 'refine'],
                mainByDefault: false,
            },
        ],
        methodology: { code: 'polyansky', title: 'Полянский' },
        indicators: [
            {
                key: 'ev:presentation_plan',
                group: 'events',
                name: 'План Презентация',
                factKey: null,
            },
            { key: 'call:30', group: 'callings', name: 'Звонки > 30 сек', factKey: null },
            {
                key: 'plan:calls_over_30s',
                group: 'plans',
                name: 'План: Звонки > 30 сек',
                factKey: 'call:30',
            },
        ],
        tags: [{ code: 'taken_to_work', title: 'Взят в работу' }],
        breakdownBases: ['call_done', 'presentation_done'],
    },
};

describe('normalizePortalViewResponse — полный ответ', () => {
    it('корректный ответ проходит как есть', () => {
        expect(normalizePortalViewResponse(FULL)).toEqual(FULL);
    });
});

describe('normalizePortalViewResponse — значения по умолчанию', () => {
    const defaults = {
        view: {
            tabsHidden: [],
            chartsEnabled: true,
            badgesMain: [],
            labels: {},
            plansEvents: false,
            plansMerged: false,
            plansCallings: false,
            airtimeMerged: false,
            planColumnsHidden: [],
            dueEnabled: false,
            decisionCallsEnabled: false,
            tasksOverdueEnabled: false,
            takenToWorkEnabled: false,
            takenToWorkCommerceTypes: ['commerc', 'ip', 'fiz', 'layer'],
            sentToDecisionEnabled: false,
            tagColumns: [],
            clientTypeSplit: [],
            tableGroups: false,
            tableHeaderMode: 'full',
            defaultColumns: [],
            columnsForAllAt: null,
            updatedBy: null,
            updatedAt: null,
        },
        canEdit: false,
        canEditTableView: false,
        supportUrl: null,
        options: {
            tabs: [],
            badges: [],
            methodology: null,
            indicators: [],
            tags: [],
            breakdownBases: [],
        },
    };

    it.each([
        ['undefined', undefined],
        ['null', null],
        ['строка', 'ok'],
        ['массив', []],
        ['пустой объект', {}],
    ])('%s → безопасные значения', (_name, raw) => {
        expect(normalizePortalViewResponse(raw)).toEqual(defaults);
    });

    it('нет view — ничего не скрыто, графики включены, набор бейджей по умолчанию', () => {
        const result = normalizePortalViewResponse({ canEdit: true });
        expect(result.view).toEqual(defaults.view);
        expect(result.canEdit).toBe(true);
    });

    it('нет options — пустые справочники, методики нет', () => {
        const result = normalizePortalViewResponse({ view: FULL.view });
        expect(result.options).toEqual(defaults.options);
        expect(result.view.chartsEnabled).toBe(false);
    });

    it('нет отдельных полей view — они заменяются значениями по умолчанию', () => {
        const result = normalizePortalViewResponse({ view: { tabsHidden: ['ai'] } });
        expect(result.view).toEqual({ ...defaults.view, tabsHidden: ['ai'] });
    });

    it('у вкладки нет признака common (старый бэк) или он не булев — false', () => {
        const result = normalizePortalViewResponse({
            options: {
                tabs: [
                    { code: 'events', name: 'События' },
                    { code: 'merged', name: 'Объединённый отчёт', common: 'yes' },
                    { code: 'all', name: 'Все', common: true },
                ],
            },
        });
        expect(result.options.tabs).toEqual([
            { code: 'events', name: 'События', common: false },
            { code: 'merged', name: 'Объединённый отчёт', common: false },
            { code: 'all', name: 'Все', common: true },
        ]);
    });

    it('chartsEnabled не булево — графики включены', () => {
        const result = normalizePortalViewResponse({ view: { chartsEnabled: 'no' } });
        expect(result.view.chartsEnabled).toBe(true);
    });

    it('chartsEnabled=false сохраняется', () => {
        const result = normalizePortalViewResponse({ view: { chartsEnabled: false } });
        expect(result.view.chartsEnabled).toBe(false);
    });

    it('не-строки в списках отбрасываются', () => {
        const result = normalizePortalViewResponse({
            view: { tabsHidden: ['ai', 7, null, '', 'digest'], badgesMain: 'x' },
        });
        expect(result.view.tabsHidden).toEqual(['ai', 'digest']);
        expect(result.view.badgesMain).toEqual([]);
    });

    it('вид таблиц: старый бэк (полей нет) или мусор — групп нет, полные названия, править нельзя', () => {
        const old = normalizePortalViewResponse({ view: {}, canEdit: true });
        expect(old.view.tableGroups).toBe(false);
        expect(old.view.tableHeaderMode).toBe('full');
        expect(old.canEditTableView).toBe(false);
        const junk = normalizePortalViewResponse({
            view: { tableGroups: 'да', tableHeaderMode: 'tiny' },
            canEditTableView: 'true',
        });
        expect(junk.view.tableGroups).toBe(false);
        expect(junk.view.tableHeaderMode).toBe('full');
        expect(junk.canEditTableView).toBe(false);
    });

    it('canEdit — только настоящее true', () => {
        expect(normalizePortalViewResponse({ canEdit: 'true' }).canEdit).toBe(false);
        expect(normalizePortalViewResponse({ canEdit: 1 }).canEdit).toBe(false);
        expect(normalizePortalViewResponse({ canEdit: true }).canEdit).toBe(true);
    });

    it('пустые «кто» и «когда» — null', () => {
        const result = normalizePortalViewResponse({
            view: { updatedBy: '  ', updatedAt: '' },
        });
        expect(result.view.updatedBy).toBeNull();
        expect(result.view.updatedAt).toBeNull();
    });
});

describe('normalizePortalViewResponse — справочники', () => {
    it('вкладки без кода или названия отбрасываются', () => {
        const result = normalizePortalViewResponse({
            options: {
                tabs: [
                    { code: 'events', name: 'События' },
                    { code: 'ai' },
                    { name: 'Без кода' },
                    'мусор',
                ],
            },
        });
        expect(result.options.tabs).toEqual([
            { code: 'events', name: 'События', common: false },
        ]);
    });

    it('бейдж без id или названия отбрасывается, остальное добирается значениями по умолчанию', () => {
        const result = normalizePortalViewResponse({
            options: {
                badges: [
                    { id: 'a', title: 'Без группы' },
                    { id: 'b' },
                    { title: 'Без id' },
                ],
            },
        });
        expect(result.options.badges).toEqual([
            {
                id: 'a',
                title: 'Без группы',
                hint: null,
                group: 'general',
                callTypes: [],
                mainByDefault: false,
            },
        ]);
    });

    it('неизвестная группа — «общие»; mainByDefault только настоящее true', () => {
        const result = normalizePortalViewResponse({
            options: {
                badges: [
                    { id: 'a', title: 'A', group: 'other', mainByDefault: 'yes' },
                    { id: 'b', title: 'B', group: 'methodology', mainByDefault: true },
                ],
            },
        });
        expect(result.options.badges.map(badge => badge.group)).toEqual([
            'general',
            'methodology',
        ]);
        expect(result.options.badges.map(badge => badge.mainByDefault)).toEqual([
            false,
            true,
        ]);
    });

    it('методика без названия — null', () => {
        const result = normalizePortalViewResponse({
            options: { methodology: { code: 'x' } },
        });
        expect(result.options.methodology).toBeNull();
    });
});

describe('safeSupportUrl — ссылка поддержки уходит в href', () => {
    it('https и http проходят', () => {
        expect(safeSupportUrl('https://t.me/support')).toBe('https://t.me/support');
        expect(safeSupportUrl('http://example.org/chat')).toBe('http://example.org/chat');
    });

    it.each([
        'javascript:alert(1)',
        'data:text/html,<b>x</b>',
        'tg://resolve?domain=support',
        'просто текст',
        '/relative/path',
        '',
        '   ',
    ])('%s → null', value => {
        expect(safeSupportUrl(value)).toBeNull();
    });

    it('не строка → null', () => {
        expect(safeSupportUrl(null)).toBeNull();
        expect(safeSupportUrl(undefined)).toBeNull();
        expect(safeSupportUrl(42)).toBeNull();
    });
});
