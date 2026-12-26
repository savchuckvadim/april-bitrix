import type { NavPage } from '../../model/navigation.types';

/**
 * «Конструктор» портала; адреса — от `/portal/:id`. «Шаблоны» — документы
 * портала с их полями и нумераторами, шаблоны КП — в «Шаблонах Word КП».
 */
export const PORTAL_KONSTRUCTOR_PAGES: readonly NavPage[] = [
    { title: 'Договоры', href: '/konstructor/contract' },
    { title: 'Единицы измерения', href: '/konstructor/measure' },
    { title: 'Шаблоны', href: '/konstructor/template' },
    { title: 'Поля', href: '/konstructor/field' },
    { title: 'Счётчики', href: '/konstructor/counter' },
    { title: 'Нумераторы', href: '/konstructor/numerator' },
    { title: 'Шаблоны договоров', href: '/konstructor/contract-template' },
    {
        title: 'Шаблоны отчётов о поставке',
        href: '/konstructor/supply-report-template',
    },
    { title: 'Шаблоны счетов', href: '/konstructor/invoice-template' },
    { title: 'Шаблоны Word КП', href: '/konstructor/word-template' },
    { title: 'Оплаты из 1С', href: '/konstructor/onec-payments' },
    { title: 'Счета 1С', href: '/konstructor/onec-invoices' },
    { title: 'Справочники 1С', href: '/konstructor/onec-catalog' },
    { title: 'Соответствия 1С', href: '/konstructor/onec-mappings' },
];
