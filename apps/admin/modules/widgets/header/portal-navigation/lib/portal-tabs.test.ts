import { describe, expect, it } from 'vitest';
import { resolveDeepRoute } from '@/modules/processes/routing/lib/resolve-deep-route';
import { buildPortalTabs } from './portal-tabs';

const PORTAL_ID = '42';
const BASE = `/portal/${PORTAL_ID}`;

const tabsAt = (pathname: string) =>
    buildPortalTabs(resolveDeepRoute(pathname, PORTAL_ID), PORTAL_ID);

const activeAt = (pathname: string): string[] =>
    tabsAt(pathname)
        .filter(tab => tab.active)
        .map(tab => tab.label);

const SECTIONS = [
    ['connection', 'Подключение'],
    ['people', 'Сотрудники'],
    ['features', 'Возможности'],
    ['cabinet', 'Кабинет'],
    ['keys', 'Ключи'],
    ['app-settings', 'Настройки'],
    ['pbx', 'Поля и сущности'],
    ['ai-settings', 'AI'],
    ['hooks', 'Хуки'],
    ['data-import', 'Импорт данных'],
    ['questionnaires', 'Анкеты'],
    ['badges', 'Бейджики'],
    ['garant', 'Гарант'],
    ['konstructor', 'Конструктор'],
    ['provider', 'Поставщики'],
    ['statistics', 'Статистика'],
    ['vendor-super-users', 'Сотрудники April'],
] as const;

describe('buildPortalTabs', () => {
    it('порядок, названия и адреса вкладок', () => {
        expect(tabsAt(BASE).map(tab => [tab.label, tab.href])).toEqual([
            ['← Все порталы', '/portal/list'],
            ['Обзор', BASE],
            ...SECTIONS.map(([section, label]) => [
                label,
                `${BASE}/${section}`,
            ]),
        ]);
    });

    it('ключи вкладок не повторяются', () => {
        const keys = tabsAt(BASE).map(tab => tab.key);
        expect(new Set(keys).size).toBe(keys.length);
    });

    it('обзор портала — горит только «Обзор»', () => {
        expect(activeAt(BASE)).toEqual(['Обзор']);
    });

    it.each(SECTIONS)('%s — горит только «%s»', (section, label) => {
        expect(activeAt(`${BASE}/${section}`)).toEqual([label]);
        expect(activeAt(`${BASE}/${section}/some-id`)).toEqual([label]);
    });

    it('события портала — не «Обзор»', () => {
        expect(activeAt(`${BASE}/event`)).toEqual([]);
    });
});
