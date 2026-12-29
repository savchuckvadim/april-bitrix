import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { configureStore } from '@reduxjs/toolkit';
import { Provider, type ProviderProps } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AprilThemeProvider } from '@workspace/theme';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import { EVENT_ROUTE_PATH } from '@/modules/processes/event/lib/event-routes';
import { ROUTE_EVENT } from '@/modules/processes/event/types/event-types';
import { EntityHeader } from './EntityHeader';

const route = vi.hoisted(() => ({ pathname: '/', hasClient: true }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
// Баррель процесса и связи тянут стор приложения целиком — берём прямые пути.
vi.mock('@/modules/processes/event', async () => ({
    ...(await import('@/modules/processes/event/lib/event-routes')),
    ...(await import('@/modules/processes/event/types/event-types')),
    useEventNavigation: () => ({ toList: vi.fn(), toItem: vi.fn() }),
}));
vi.mock('@/modules/entities/RelatedCrm', () => ({
    useCurrentRelations: () => ({ descriptor: route.hasClient ? {} : null }),
}));

// Соседи по шапке к чипам отношения не имеют, а стора тянут целиком.
const stub = vi.hoisted(() => (name: string) => () => `[${name}]`);
vi.mock('./EntityActions', () => ({ EntityActions: stub('действия') }));
vi.mock('./EntityBar', () => ({ EntityBar: stub('воронка') }));
vi.mock('./EntityEventRow', () => ({ EntityEventRow: stub('дело') }));
vi.mock('./EntityIdentity', () => ({ EntityIdentity: stub('название') }));
vi.mock('./EntityWarningsFloat', () => ({ EntityWarningsFloat: stub('хинты') }));
vi.mock('../lib/hooks/use-entity-warnings', () => ({
    useEntityWarnings: () => [],
}));
vi.mock('../lib/hooks/use-entity-warning-handlers', () => ({
    useEntityWarningHandlers: () => ({}),
}));
vi.mock('../lib/hooks/use-relation-notice-warnings', () => ({
    useRelationNoticeWarnings: () => [],
}));
vi.mock('@/modules/features/Inn', () => ({ InnControl: stub('ИНН') }));
vi.mock('@/modules/features/HeadMode', () => ({ HeadModeBanner: () => null }));
vi.mock('@/modules/features/Impersonation', () => ({
    ImpersonationBanner: () => null,
}));

const STATUS_ITEMS = [
    { code: 'free', name: 'Свободен', bitrixId: 1 },
    { code: 'chok', name: 'ЧОК', bitrixId: 2 },
];
const TYPE_FIELD = {
    code: 'op_client_type',
    bitrixId: 'OP_CLIENT_TYPE',
    items: [{ code: 'commerc', bitrixId: 5697, name: 'Коммерческие' }],
};
const emptyProp = { field: null, items: [], current: null, isLoading: false };

interface Options {
    mode?: APP_DISPLAY_MODE;
    company?: Record<string, unknown> | null;
    withStatusField?: boolean;
    withTypeField?: boolean;
    isTypeRequired?: boolean;
}

const render = ({
    mode = APP_DISPLAY_MODE.ENTITY_CARD,
    company = { ID: '5', TITLE: 'Тест' },
    withStatusField = true,
    withTypeField = true,
    isTypeRequired = false,
}: Options = {}): string => {
    const state = {
        app: {
            bitrix: {
                from: 'company',
                company,
                deal: null,
                lead: null,
                placement: { placement: 'CRM_COMPANY_DETAIL_TAB' },
            },
            display: { mode },
            config: { requireClientType: isTypeRequired },
        },
        company: {
            color: emptyProp,
            current: emptyProp,
            status: withStatusField
                ? {
                      ...emptyProp,
                      field: { code: 'op_client_status' },
                      items: STATUS_ITEMS,
                      current: STATUS_ITEMS[1],
                  }
                : emptyProp,
        },
        portal: {
            portal: {
                company: { bitrixfields: withTypeField ? [TYPE_FIELD] : [] },
                bitrixDeal: { bitrixfields: [] },
            },
        },
        clientType: { saved: null, isSaving: false, error: '' },
        eventItemMenu: { type: 'result' },
    };
    route.hasClient = Boolean(company);
    const store = configureStore({
        reducer: (current: unknown = state) => current,
    });
    return renderToStaticMarkup(
        // children — третьим аргументом (правило react/no-children-prop),
        // поэтому пропсы без него приводим к полному типу.
        createElement(
            Provider,
            { store } as ProviderProps,
            createElement(AprilThemeProvider, null, createElement(EntityHeader)),
        ),
    );
};

const count = (html: string, label: string): number =>
    html.split(`aria-label="${label}"`).length - 1;

/*
 * Обращение клиента 29.12.2026: во вкладке компании негде было отметить
 * чужого обслуживающего клиента («ЧОК»). Статус и тип стоят в микрохедере
 * на обоих экранах, а широкая шапка не получает второй копии.
 */
describe('шапка узкой раскладки — статус и тип клиента', () => {
    beforeEach(() => {
        route.pathname = EVENT_ROUTE_PATH[ROUTE_EVENT.LIST];
    });

    it('список дел: оба чипа рядом с действиями', () => {
        const html = render();
        expect(count(html, 'Статус клиента')).toBe(1);
        expect(count(html, 'Тип клиента')).toBe(1);
        expect(html.indexOf('Статус клиента')).toBeLessThan(
            html.indexOf('[действия]'),
        );
    });

    it('экран дела: чипы стоят после названия дела', () => {
        route.pathname = EVENT_ROUTE_PATH[ROUTE_EVENT.ITEM];
        const html = render();
        expect(count(html, 'Статус клиента')).toBe(1);
        expect(count(html, 'Тип клиента')).toBe(1);
        expect(html.indexOf('[дело]')).toBeLessThan(
            html.indexOf('Статус клиента'),
        );
    });

    it('широкая раскладка: каждый чип по-прежнему один', () => {
        const html = render({ mode: APP_DISPLAY_MODE.TIMELINE });
        expect(count(html, 'Статус клиента')).toBe(1);
        expect(count(html, 'Тип клиента')).toBe(1);
    });

    it('поля нет на портале — чипа нет, второй остаётся', () => {
        const html = render({ withStatusField: false });
        expect(count(html, 'Статус клиента')).toBe(0);
        expect(count(html, 'Тип клиента')).toBe(1);
    });

    it('клиент не определён — чипов нет, действия на месте', () => {
        const html = render({ company: null });
        expect(count(html, 'Статус клиента')).toBe(0);
        expect(count(html, 'Тип клиента')).toBe(0);
        expect(html).toContain('[действия]');
    });

    it('обязательный тип не выбран — рамка красная, как в широкой шапке', () => {
        expect(render({ isTypeRequired: true })).toContain(
            'border-destructive/60',
        );
        expect(render()).not.toContain('border-destructive/60');
    });
});
