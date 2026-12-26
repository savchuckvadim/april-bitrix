import type { NavSection } from '../../model/navigation.types';

export const SETTINGS_SECTION: NavSection = {
    title: 'Настройки',
    items: [
        { title: 'Настройки April', href: '/settings' },
        { title: 'Почта', href: '/settings/mail' },
        // Порталы с Google-таблицей KPI клиента: запись, последняя дата, ошибка
        { title: 'Google-таблицы KPI', href: '/settings/kpi-sheets' },
        { title: 'Хуки', href: '/hooks' },
        // Картинки и видео страниц сайта April
        { title: 'Сайт', href: '/site/media' },
    ],
};
