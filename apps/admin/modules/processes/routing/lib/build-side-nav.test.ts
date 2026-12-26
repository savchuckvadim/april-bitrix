import { describe, expect, it } from 'vitest';
import type { SideNavItem } from '../model/navigation.types';
import { buildSideNav } from './build-side-nav';

const titlesAt = (pathname: string | null): string[] =>
    buildSideNav(pathname).items.map(item => item.title);

const openAt = (pathname: string | null): SideNavItem | undefined =>
    buildSideNav(pathname).items.find(item => item.open);

/** Что горит на всём меню — названиями. */
const activeAt = (pathname: string | null): string[] =>
    buildSideNav(pathname)
        .items.flatMap(item => [item, ...item.pages])
        .filter(link => link.active)
        .map(link => link.title);

const HOME = ['Главная', 'Подключение', 'Клиенты', 'Порталы'];

describe('buildSideNav: разделы', () => {
    it('на главной — главная и начало работы с клиентом', () => {
        expect(titlesAt('/dashboard')).toEqual(HOME);
        expect(activeAt('/dashboard')).toEqual(['Главная']);
    });

    it('адрес не из меню — меню главной, не горит ничего', () => {
        expect(titlesAt('/no-such-page')).toEqual(HOME);
        expect(activeAt('/no-such-page')).toEqual([]);
        expect(titlesAt(null)).toEqual(HOME);
    });

    it('в разделе — его подразделы, страницы видны только у открытого', () => {
        const { portalId, items } = buildSideNav('/marketplace/installs/7');

        expect(portalId).toBeNull();
        expect(items.map(item => [item.title, item.expandable])).toEqual([
            ['Подключение', true],
            ['Клиенты', false],
            ['Порталы', false],
            ['Поддержка', false],
        ]);
        expect(items[0]?.pages.map(page => [page.group, page.title])).toEqual([
            ['Локальное приложение', 'Новое подключение'],
            ['Локальное приложение', 'Подключения'],
            ['Локальное приложение', 'Виджеты приложения'],
            ['Локальное приложение', 'Ключи приложений'],
            ['Локальное приложение', 'Установки'],
            ['Локальное приложение', 'Журнал событий'],
            ['Локальное приложение', 'Инструкция'],
            ['Маркетплейс (не используется)', 'Заявки'],
            ['Маркетплейс (не используется)', 'Коды подключения'],
        ]);

        const catalog = buildSideNav('/garant/measures').items;
        expect(catalog.map(item => item.pages.length > 0)).toEqual([
            false,
            true,
            false,
        ]);
    });

    it.each([
        // У страницы тот же адрес, что у подраздела, — горит страница.
        ['/connect', 'Подключения'],
        ['/connect/new', 'Новое подключение'],
        ['/connect/portal/42', 'Подключения'],
        ['/marketplace/installs/7', 'Установки'],
        ['/portal/list/new', 'Порталы'],
        // У подраздела своя страница, в списке её нет, — горит он сам.
        ['/konstructor', 'Конструктор'],
        ['/konstructor/contract-template/7', 'Шаблоны договоров'],
        ['/ai-analytics/audit', 'Аудит данных'],
        ['/settings/mail', 'Почта'],
        ['/settings', 'Настройки April'],
    ])('%s — горит только «%s»', (pathname, title) => {
        expect(activeAt(pathname)).toEqual([title]);
    });
});

describe('buildSideNav: карточка портала', () => {
    it('своё меню вместо раздела «Клиенты»', () => {
        const { portalId, items } = buildSideNav('/portal/42/keys');

        expect(portalId).toBe('42');
        expect(items[0]).toMatchObject({ title: 'Обзор', href: '/portal/42' });
        expect(items.map(item => item.title)).not.toContain('Порталы');
    });

    it('список порталов и мастер подключения — ещё не карточка', () => {
        expect(buildSideNav('/portal/list').portalId).toBeNull();
        expect(buildSideNav('/connect/portal/42').portalId).toBeNull();
    });

    it.each([
        ['/portal/42', 'Обзор'],
        ['/portal/42/edit', 'Обзор'],
        ['/portal/42/hooks/lead-to-work', 'Хуки'],
        ['/portal/42/pbx', 'Поля и сущности'],
        ['/portal/42/pbx/smart/db/7', 'Смарт-процессы'],
        ['/portal/42/provider', 'Список поставщиков'],
        ['/portal/42/provider/images', 'Печати, подписи и логотипы'],
        [
            '/portal/42/statistics/transcription-spend',
            'Расход на распознавание',
        ],
    ])('%s — горит только «%s»', (pathname, title) => {
        expect(activeAt(pathname)).toEqual([title]);
    });

    it('раскрыт только открытый пункт', () => {
        const { items } = buildSideNav('/portal/42/konstructor/field');

        expect(openAt('/portal/42/konstructor/field')?.title).toBe(
            'Конструктор',
        );
        expect(
            items.filter(item => item.pages.length > 0).map(item => item.title),
        ).toEqual(['Конструктор']);
    });
});
