import type { NavPage } from '../../model/navigation.types';

/** «Поля и сущности» портала; адреса — от `/portal/:id`. */
export const PORTAL_PBX_PAGES: readonly NavPage[] = [
    { title: 'Компания', href: '/pbx/company' },
    { title: 'Сделка', href: '/pbx/deal' },
    { title: 'Пользователь', href: '/pbx/user' },
    { title: 'Задача', href: '/pbx/task' },
    { title: 'Отдел', href: '/pbx/departament' },
    { title: 'Группа звонков', href: '/pbx/group' },
    { title: 'Смарт-процессы', href: '/pbx/smart' },
    { title: 'RPA', href: '/pbx/rpa' },
    { title: 'Лид', href: '/pbx/lead' },
    { title: 'Контакт', href: '/pbx/contact' },
    { title: 'Реквизиты', href: '/pbx/rq' },
    { title: 'Списки', href: '/pbx/list' },
];
