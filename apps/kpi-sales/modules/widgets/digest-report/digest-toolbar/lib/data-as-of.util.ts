import { format } from 'date-fns';
import { staleDataAsOf } from '@/modules/shared/lib/data-as-of/data-as-of.util';

/**
 * Подпись «Данные на ЧЧ:ММ» из готовой копии дня. Нужна ли она — общее с
 * KPI-отчётом правило (staleDataAsOf): копия старше сборки ответа больше чем
 * на 2 минуты, по времени сервера, не по часам браузера.
 * Только для сегодняшнего дня: закрытый день полон, а автообновления у него нет.
 * Нет поля, null, неверная дата или копия свежая — null (подпись не нужна).
 */
export const formatDataAsOf = (
    dataAsOf: string | null | undefined,
    generatedAt: string | undefined,
    isToday: boolean,
): string | null => {
    if (!isToday) return null;
    const asOf = staleDataAsOf(dataAsOf, generatedAt);
    return asOf
        ? `Данные на ${format(asOf, 'HH:mm')} · обновляются автоматически`
        : null;
};
