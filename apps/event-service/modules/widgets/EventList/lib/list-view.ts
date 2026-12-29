export type EventListView = 'cards' | 'table';

/** Карточками показываем, пока задач строго меньше этого числа. */
export const CARD_VIEW_TASKS_THRESHOLD = 3;

/** Уже этого окна колонкам таблицы тесно: кнопки уехали бы за край. */
export const TABLE_MIN_WIDTH = 1024;

export const getEventListView = (
    tasksCount: number,
    windowWidth: number,
): EventListView =>
    tasksCount < CARD_VIEW_TASKS_THRESHOLD || windowWidth < TABLE_MIN_WIDTH
        ? 'cards'
        : 'table';
