import { format } from 'date-fns';

/**
 * Тихая подпись, пока данные на экране, а запрос в работе: части разделов
 * на экране ещё нет (дайджест по частям) — «догружаем», иначе показанное
 * просто пересчитывается — «обновляем».
 */
export const busyWithDataText = (partsPending: boolean): string =>
    partsPending ? 'догружаем…' : 'обновляем…';

/** «обновлено 10:15» из ISO-момента сборки; null — нет момента. */
export const formatGeneratedAt = (generatedAt: string | undefined): string | null => {
    if (!generatedAt) return null;
    const date = new Date(generatedAt);
    if (Number.isNaN(date.getTime())) return null;
    return `обновлено ${format(date, 'HH:mm')}`;
};
