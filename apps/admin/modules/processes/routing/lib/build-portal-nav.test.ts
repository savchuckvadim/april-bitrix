import { describe, expect, it } from 'vitest';
import { buildPortalNav } from './build-portal-nav';

const nav = buildPortalNav('42');

const titlesOf = (group: string): string[] =>
    nav.filter(item => item.group === group).map(item => item.title);

describe('buildPortalNav', () => {
    it('четыре группы с пунктами по порядку', () => {
        expect([...new Set(nav.map(item => item.group))]).toEqual([
            'Клиент',
            'Настройка',
            'КП и договоры',
            'Служебное',
        ]);
        expect(titlesOf('Клиент')).toEqual([
            'Обзор',
            'Подключение',
            'Сотрудники',
            'Кабинет',
            'Возможности',
        ]);
        expect(titlesOf('Настройка')).toEqual([
            'Ключи',
            'Настройки приложений',
            'Поля и сущности',
            'AI',
            'Хуки',
            'Анкеты',
            'Бейджики',
            'Импорт данных',
        ]);
        expect(titlesOf('КП и договоры')).toEqual([
            'Гарант',
            'Конструктор',
            'Поставщики',
        ]);
        expect(titlesOf('Служебное')).toEqual([
            'Статистика',
            'Сотрудники April',
        ]);
    });

    it('страницы есть только у пунктов, которые раскрываются', () => {
        expect(nav.filter(item => item.pages).map(item => item.title)).toEqual([
            'Поля и сущности',
            'Гарант',
            'Конструктор',
            'Поставщики',
            'Статистика',
        ]);
    });

    it('адреса пунктов и страниц — от карточки своего портала', () => {
        expect(nav[0]?.href).toBe('/portal/42');
        for (const { href, pages = [] } of nav) {
            for (const address of [href, ...pages.map(page => page.href)]) {
                expect(address).toMatch(/^\/portal\/42(\/[a-z0-9-]+)*$/);
            }
        }
        expect(buildPortalNav('7')[1]?.href).toBe('/portal/7/connection');
    });
});
