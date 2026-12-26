import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NAV_SECTIONS } from '../consts/nav-sections.const';
import type { NavItem } from '../model/navigation.types';
import { buildHeaderNav } from './build-header-nav';
import { buildPortalNav } from './build-portal-nav';
import { buildSideNav } from './build-side-nav';

const PORTAL_ID = '42';
const PORTAL = `/portal/${PORTAL_ID}`;

const under = (base: string, paths: readonly string[]): string[] =>
    paths.map(path => `${base}${path}`);

const STATISTICS_TABS = under('/statistics', [
    '/transcription',
    '/ai',
    '/transcription-spend',
]);

/** Меню до переделки: ссылки шапки, вкладки статистики, боковые меню. */
const OLD_ADDRESSES = [
    '/dashboard',
    '/connect',
    '/client',
    '/portal/list',
    '/statistics',
    '/garant',
    '/konstructor',
    '/event',
    '/ai-knowledge',
    '/hooks',
    '/support',
    '/logs',
    '/database',
    '/renewal-offer',
    '/site/media',
    '/settings',
    '/settings/kpi-sheets',
    ...STATISTICS_TABS,
    ...under('/connect', ['/new', '/widgets']),
    ...under('/marketplace', [
        '/secrets',
        '/installs',
        '/events',
        '/cabinet-guide',
        '/applications',
        '/invites',
    ]),
    ...under('/ai-analytics', [
        '/refresh',
        '/audit',
        '/model',
        '/call-reviews',
        '/guide',
        '/prompt',
        '/methodologies',
    ]),
    ...under('/garant', [
        '/catalog-tables',
        '/measures',
        '/contracts',
        '/regions',
        '/supplies',
        '/prof-prices',
        '/complect',
        '/packages',
        '/infoblocks',
        '/info-groups',
    ]),
    ...under('/konstructor', [
        '/word-template',
        '/pdf-template',
        '/contract',
        '/measure',
        '/contract-template',
        '/supply-report-template',
        '/invoice-template',
        '/public-link',
        '/offer-letter',
    ]),
];

/** Карточка портала до переделки: её вкладки и их боковые меню. */
const OLD_PORTAL_ADDRESSES = under(PORTAL, [
    '',
    '/connection',
    '/people',
    '/features',
    '/cabinet',
    '/keys',
    '/app-settings',
    '/pbx',
    '/ai-settings',
    '/hooks',
    '/data-import',
    '/questionnaires',
    '/badges',
    '/garant',
    '/konstructor',
    '/provider',
    '/provider/images',
    '/statistics',
    '/vendor-super-users',
    ...STATISTICS_TABS,
    ...under('/pbx', [
        '/company',
        '/deal',
        '/user',
        '/task',
        '/departament',
        '/group',
        '/smart',
        '/rpa',
        '/lead',
        '/contact',
        '/rq',
        '/list',
    ]),
    ...under('/garant', ['/measures', '/contracts', '/regions']),
    ...under('/konstructor', [
        '/contract',
        '/measure',
        '/template',
        '/field',
        '/counter',
        '/numerator',
        '/contract-template',
        '/supply-report-template',
        '/invoice-template',
        '/word-template',
        '/onec-payments',
        '/onec-invoices',
        '/onec-catalog',
        '/onec-mappings',
    ]),
]);

/** Страницы без меню: переход на главную и вход. */
const PAGES_WITHOUT_MENU = ['/', '/auth/login'];

/** Адреса страниц из папки `app`: `(группы)` убраны, вместо `[id]` — номер. */
const PAGES = readdirSync(resolve(__dirname, '../../../../app'), {
    encoding: 'utf8',
    recursive: true,
})
    .map(file => file.split(/[\\/]/))
    .filter(path => /^page\.tsx?$/.test(path.at(-1) ?? ''))
    .map(path =>
        path
            .slice(0, -1)
            .filter(segment => !segment.startsWith('('))
            .map(segment => (segment.startsWith('[') ? PORTAL_ID : segment)),
    )
    .map(segments => `/${segments.join('/')}`);

const PAGES_WITH_MENU = PAGES.filter(
    page => !PAGES_WITHOUT_MENU.includes(page),
);

const MENU_ITEMS: readonly NavItem[] = [
    ...NAV_SECTIONS.flatMap(section => section.items),
    ...buildPortalNav(PORTAL_ID),
];

/** Адреса пункта; первая его страница бывает на том же адресе, что и он. */
const addressesOf = ({ href, pages = [] }: NavItem): string[] => [
    ...new Set([href, ...pages.map(page => page.href)]),
];

const MENU_ADDRESSES = MENU_ITEMS.flatMap(addressesOf);

const missingFrom = (
    addresses: readonly string[],
    expected: readonly string[],
): string[] => expected.filter(address => !addresses.includes(address));

describe('меню админки: ничего не потеряно', () => {
    it('каждый адрес прежних меню есть в новом', () => {
        expect(missingFrom(MENU_ADDRESSES, OLD_ADDRESSES)).toEqual([]);
        expect(missingFrom(MENU_ADDRESSES, OLD_PORTAL_ADDRESSES)).toEqual([]);
    });

    it('у каждого адреса меню есть страница', () => {
        expect(missingFrom(PAGES, MENU_ADDRESSES)).toEqual([]);
    });

    it('адрес принадлежит одному пункту', () => {
        const repeated = MENU_ADDRESSES.filter(
            (address, index) => MENU_ADDRESSES.indexOf(address) !== index,
        );

        expect(repeated).toEqual([]);
    });

    it('названия — по-русски', () => {
        const titles = [
            ...NAV_SECTIONS,
            ...MENU_ITEMS,
            ...MENU_ITEMS.flatMap(item => item.pages ?? []),
        ].map(({ title }) => title);

        expect(
            [...new Set(titles)].filter(title => !/[а-яё]/i.test(title)),
        ).toEqual(['AI', 'RPA']);
    });
});

describe('меню админки: на любой странице понятно, где находишься', () => {
    it('в шапке открыт ровно один раздел и один его подраздел', () => {
        const wrong = PAGES_WITH_MENU.filter(page => {
            const open = buildHeaderNav(page).filter(section => section.open);
            const items = open.flatMap(section =>
                section.items.filter(item => item.open),
            );
            return open.length !== 1 || items.length !== 1;
        });

        expect(wrong).toEqual([]);
    });

    it('сбоку горит ровно один пункт', () => {
        const wrong = PAGES_WITH_MENU.filter(page => {
            const active = buildSideNav(page)
                .items.flatMap(item => [item, ...item.pages])
                .filter(link => link.active);
            return active.length !== 1;
        });

        expect(wrong).toEqual([]);
    });
});
