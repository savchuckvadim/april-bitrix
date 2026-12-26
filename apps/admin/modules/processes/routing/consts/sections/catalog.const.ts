import type { NavItem, NavSection } from '../../model/navigation.types';

/**
 * Общее для всех порталов. «Виды договоров» — справочник, «Шаблоны договоров»
 * — файлы, по которым собирается сам документ.
 */
const KONSTRUCTOR_ITEM: NavItem = {
    title: 'Конструктор',
    href: '/konstructor',
    pages: [
        { title: 'Шаблоны Word КП', href: '/konstructor/word-template' },
        { title: 'Шаблоны PDF КП', href: '/konstructor/pdf-template' },
        { title: 'Виды договоров', href: '/konstructor/contract' },
        { title: 'Единицы измерения', href: '/konstructor/measure' },
        { title: 'Шаблоны договоров', href: '/konstructor/contract-template' },
        {
            title: 'Шаблоны отчётов о поставке',
            href: '/konstructor/supply-report-template',
        },
        { title: 'Шаблоны счетов', href: '/konstructor/invoice-template' },
        { title: 'Публичные ссылки', href: '/konstructor/public-link' },
        { title: 'Письма КП', href: '/konstructor/offer-letter' },
    ],
};

/** «Таблицы каталога» правят весь каталог файлом, остальное — по одной записи. */
const GARANT_ITEM: NavItem = {
    title: 'Гарант',
    href: '/garant',
    pages: [
        { title: 'Таблицы каталога', href: '/garant/catalog-tables' },
        { title: 'Единицы измерения', href: '/garant/measures' },
        { title: 'Виды договоров', href: '/garant/contracts' },
        { title: 'Регионы', href: '/garant/regions' },
        { title: 'Виды поставок', href: '/garant/supplies' },
        { title: 'Цены PROF', href: '/garant/prof-prices' },
        { title: 'Комплекты', href: '/garant/complect' },
        { title: 'Пакеты услуг', href: '/garant/packages' },
        { title: 'Инфоблоки', href: '/garant/infoblocks' },
        { title: 'Группы инфоблоков', href: '/garant/info-groups' },
    ],
};

export const CATALOG_SECTION: NavSection = {
    title: 'КП и каталог',
    items: [
        KONSTRUCTOR_ITEM,
        GARANT_ITEM,
        // Персональные ссылки действующим клиентам со своими ценами
        { title: 'КП на год', href: '/renewal-offer' },
    ],
};
