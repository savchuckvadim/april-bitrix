/**
 * Выбор представления списка дел. Пока дел мало — карточки: в них помещается
 * саммари и контекст, и менеджеру не надо открывать каждое дело. Когда дел
 * много, карточки перестают помещаться на экран — переключаемся на таблицу.
 *
 * `alwaysTable` — черта темы listAlwaysTable во вкладке карточки (small
 * display): таблица при любом числе дел, как в «олдскульной» версии.
 */
export type EventListView = 'cards' | 'table';

/** Карточками показываем, пока дел строго меньше этого числа. */
export const CARD_VIEW_TASKS_THRESHOLD = 3;

export const getEventListView = (
    tasksCount: number,
    alwaysTable = false,
): EventListView =>
    alwaysTable || tasksCount >= CARD_VIEW_TASKS_THRESHOLD ? 'table' : 'cards';
