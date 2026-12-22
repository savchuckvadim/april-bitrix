import { format } from 'date-fns';

/** Порог: подпись «Данные на…» нужна, если копия старше сборки ответа больше чем на 2 минуты. */
export const DATA_AS_OF_THRESHOLD_MS = 2 * 60 * 1000;

/**
 * Подпись «Данные на ЧЧ:ММ» из готовой копии дня. Сравнение — по времени
 * сервера (dataAsOf против generatedAt того же ответа), не по часам браузера.
 * Только для сегодняшнего дня: закрытый день полон, а автообновления у него нет.
 * Нет поля, null, неверная дата или копия свежая — null (подпись не нужна).
 */
export const formatDataAsOf = (
    dataAsOf: string | null | undefined,
    generatedAt: string | undefined,
    isToday: boolean,
): string | null => {
    if (!isToday || !dataAsOf || !generatedAt) return null;
    const asOf = new Date(dataAsOf);
    const generated = new Date(generatedAt);
    if (Number.isNaN(asOf.getTime()) || Number.isNaN(generated.getTime())) return null;
    if (generated.getTime() - asOf.getTime() <= DATA_AS_OF_THRESHOLD_MS) return null;
    return `Данные на ${format(asOf, 'HH:mm')} · обновляются автоматически`;
};
