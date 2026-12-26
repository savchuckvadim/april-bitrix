import type { NavItem, NavSection } from '../../model/navigation.types';

/** Корня `/ai-analytics` нет: раздел открывается аудитом. */
const AI_ANALYTICS_ITEM: NavItem = {
    title: 'AI-аналитика',
    href: '/ai-analytics/audit',
    pages: [
        { title: 'Обновить всё', href: '/ai-analytics/refresh' },
        { title: 'Аудит данных', href: '/ai-analytics/audit' },
        { title: 'Модель и обратная связь', href: '/ai-analytics/model' },
        { title: 'Отзывы о разборах', href: '/ai-analytics/call-reviews' },
        { title: 'Путеводитель', href: '/ai-analytics/guide' },
        { title: 'Запрос к модели', href: '/ai-analytics/prompt' },
        { title: 'Методики продаж', href: '/ai-analytics/methodologies' },
    ],
};

export const AI_SECTION: NavSection = {
    title: 'AI',
    items: [
        AI_ANALYTICS_ITEM,
        { title: 'База знаний AI', href: '/ai-knowledge' },
    ],
};
