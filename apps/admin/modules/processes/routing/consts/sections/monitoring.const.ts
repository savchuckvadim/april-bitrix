import type { NavSection } from '../../model/navigation.types';
import { STATISTICS_PAGES } from '../statistics-pages.const';

export const MONITORING_SECTION: NavSection = {
    title: 'Наблюдение',
    items: [
        {
            title: 'Статистика',
            href: '/statistics',
            pages: STATISTICS_PAGES,
        },
        { title: 'События', href: '/event' },
        { title: 'Журналы', href: '/logs' },
        { title: 'База данных', href: '/database' },
    ],
};
