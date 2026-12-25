import { describe, expect, it } from 'vitest';
import { resolveActiveSidebarHref } from '@/modules/shared/ui/sidebar/lib/sidebar-active.util';
import {
    clientsEntities,
    connectEntities,
    garantEntities,
    homeEntities,
    konstructorEntities,
} from '../consts/routes.consts';
import type { Entity } from '../consts/routes.consts';
import { resolveDeepRoute } from './resolve-deep-route';
import { resolveSideBar } from './resolve-side-bar';

const PORTAL_ID = '42';

const viewOf = (pathname: string, portalId = '') =>
    resolveSideBar(resolveDeepRoute(pathname, portalId));

/** Полные ссылки меню — ровно те, что рисует боковая панель. */
const linksOf = (pathname: string, portalId = ''): string[] => {
    const view = viewOf(pathname, portalId);
    return view.currentNavItems.map(
        entity => `${view.baseUrl}${entity.item.get.url}`,
    );
};

const titlesByGroup = (entities: Entity[], group: string): string[] =>
    entities
        .filter(entity => entity.group === group)
        .map(entity => entity.item.title);

describe('resolveSideBar: умолчание — меню главной', () => {
    it.each(['/dashboard', '/statistics', '/event', '/database'])(
        '%s получает меню главной, а не «Гарант»',
        pathname => {
            expect(viewOf(pathname)).toEqual({
                currentNavItems: homeEntities,
                baseUrl: '',
            });
        },
    );

    it('ссылки меню главной', () => {
        expect(linksOf('/dashboard')).toEqual([
            '/dashboard',
            '/connect',
            '/client',
            '/portal/list',
        ]);
    });

    it('меню «Гарант» — только у раздела /garant', () => {
        expect(viewOf('/garant/measures')).toEqual({
            currentNavItems: garantEntities,
            baseUrl: '/garant',
        });
    });
});

describe('resolveSideBar: клиенты и порталы', () => {
    it.each([
        ['/client', ''],
        ['/client/7/edit', ''],
        ['/portal/list', ''],
        ['/portal/list/new', ''],
        [`/portal/${PORTAL_ID}`, PORTAL_ID],
        [`/portal/${PORTAL_ID}/edit`, PORTAL_ID],
        [`/portal/${PORTAL_ID}/cabinet`, PORTAL_ID],
        [`/portal/${PORTAL_ID}/connection`, PORTAL_ID],
        [`/portal/${PORTAL_ID}/people`, PORTAL_ID],
        [`/portal/${PORTAL_ID}/features`, PORTAL_ID],
        [`/portal/${PORTAL_ID}/vendor-super-users`, PORTAL_ID],
        [`/portal/${PORTAL_ID}/statistics/ai`, PORTAL_ID],
    ])('%s — меню «Клиенты и порталы»', (pathname, portalId) => {
        expect(viewOf(pathname, portalId).currentNavItems).toBe(
            clientsEntities,
        );
        // Полные пути: ссылка не приклеивается к адресу раздела.
        expect(linksOf(pathname, portalId)).toEqual([
            '/client',
            '/portal/list',
        ]);
    });
});

describe('resolveSideBar: раздел «Подключение»', () => {
    it.each([
        ['/connect', ''],
        ['/connect/new', ''],
        ['/connect/widgets', ''],
        // Мастер: id портала в адресе есть, но это не карточка портала.
        [`/connect/portal/${PORTAL_ID}`, PORTAL_ID],
        ['/marketplace/secrets', ''],
        ['/marketplace/invites', ''],
    ])('%s — меню раздела', (pathname, portalId) => {
        expect(viewOf(pathname, portalId)).toEqual({
            currentNavItems: connectEntities,
            baseUrl: '',
        });
    });

    it('первыми — новое подключение и доска', () => {
        expect(linksOf('/connect').slice(0, 2)).toEqual([
            '/connect/new',
            '/connect',
        ]);
    });

    it('две группы: локальное приложение и неиспользуемый маркетплейс', () => {
        expect(titlesByGroup(connectEntities, 'Локальное приложение')).toEqual([
            'Новое подключение',
            'Подключения',
            'Виджеты приложения',
            'Ключи приложений',
            'Установки',
            'Журнал событий',
            'Инструкция',
        ]);
        expect(
            titlesByGroup(connectEntities, 'Маркетплейс (не используется)'),
        ).toEqual(['Заявки', 'Коды подключения']);
    });

    it.each(['/connect', '/connect/new', '/connect/widgets'])(
        '%s — горит только свой пункт',
        pathname => {
            expect(resolveActiveSidebarHref(linksOf(pathname), pathname)).toBe(
                pathname,
            );
        },
    );

    it('номера пунктов раздела не повторяются', () => {
        const ids = connectEntities.map(({ id }) => id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('«Клиентов» в меню раздела больше нет', () => {
        expect(linksOf('/connect')).not.toContain('/client');
    });
});

describe('resolveSideBar: конструктор', () => {
    it('«Письма КП» ведут на страницу писем', () => {
        expect(viewOf('/konstructor').currentNavItems).toBe(
            konstructorEntities,
        );
        expect(linksOf('/konstructor')).toContain('/konstructor/offer-letter');
    });
});
