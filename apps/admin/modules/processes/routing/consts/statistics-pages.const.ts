import type { NavPage } from '../model/navigation.types';

/** Страницы статистики: адреса одни и те же от корня и от `/portal/:id`. */
export const STATISTICS_PAGES: readonly NavPage[] = [
    { title: 'Транскрипции', href: '/statistics/transcription' },
    { title: 'AI-записи', href: '/statistics/ai' },
    {
        title: 'Расход на распознавание',
        href: '/statistics/transcription-spend',
    },
];
