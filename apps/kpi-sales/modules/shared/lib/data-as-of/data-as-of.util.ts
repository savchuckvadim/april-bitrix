/**
 * Правило подписи «Данные на ЧЧ:ММ» — одно на дайджест (готовая копия дня) и
 * KPI-отчёт (предварительные цифры хранилища): подпись нужна, только если
 * данные отстают от сборки ответа больше чем на 2 минуты. Сравнение — по
 * времени сервера (dataAsOf против generatedAt того же ответа), не по часам
 * браузера: часы компьютера сотрудника могут спешить или отставать.
 */

/** Порог: данные старше сборки ответа больше чем на это — подпись нужна. */
export const DATA_AS_OF_THRESHOLD_MS = 2 * 60 * 1000;

/**
 * Момент данных, если они отстают от сборки ответа больше порога; иначе null
 * (подпись не нужна). Нет поля, null, неверная дата — тоже null.
 */
export const staleDataAsOf = (
    dataAsOf: string | null | undefined,
    generatedAt: string | null | undefined,
): Date | null => {
    if (!dataAsOf || !generatedAt) return null;
    const asOf = new Date(dataAsOf);
    const generated = new Date(generatedAt);
    if (Number.isNaN(asOf.getTime()) || Number.isNaN(generated.getTime())) {
        return null;
    }
    return generated.getTime() - asOf.getTime() > DATA_AS_OF_THRESHOLD_MS
        ? asOf
        : null;
};
