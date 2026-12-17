/**
 * Название варианта, которое конструктор даёт сам: комплект и поставка главной
 * строки («Гарант-Офис · Интернет 1 ОД»). Нет ни того ни другого — «Вариант N».
 * Название, которое уже занято в сделке, получает номер в скобках.
 */

export interface VariantTitleInput {
    /** Краткое название комплекта главной строки */
    complectName?: string | null;
    /** Краткое название поставки главной строки */
    supplyName?: string | null;
    /** Названия вариантов сделки, которые уже есть */
    takenTitles: readonly string[];
    /** Сколько вариантов уже есть (названия могут быть ещё не загружены); по умолчанию — число названий */
    existingCount?: number;
}

const normalize = (title: string): string => title.trim().toLocaleLowerCase('ru');

const pickFree = (base: string, takenTitles: readonly string[]): string => {
    const taken = new Set(takenTitles.map(normalize));
    if (!taken.has(normalize(base))) return base;
    let index = 2;
    while (taken.has(normalize(`${base} (${index})`))) index += 1;
    return `${base} (${index})`;
};

/** Первое свободное название «Вариант N» после уже созданных. */
export const buildFallbackVariantTitle = (
    takenTitles: readonly string[],
    existingCount: number = takenTitles.length,
): string => pickFree(`Вариант ${existingCount + 1}`, takenTitles);

/**
 * Название существующего варианта для текстов и заголовков: заголовок его
 * элемента смарта, пока элемент не загружен или пуст — «Вариант N» с номером
 * элемента. Одно правило для всех экранов.
 */
export const resolveVariantTitle = (
    items: readonly { id: number; title: string }[],
    variantSmartId: number,
): string =>
    items.find(item => item.id === variantSmartId)?.title.trim() || `Вариант ${variantSmartId}`;

export const buildVariantTitle = ({
    complectName,
    supplyName,
    takenTitles,
    existingCount,
}: VariantTitleInput): string => {
    const base = [complectName, supplyName]
        .map(part => part?.trim() ?? '')
        .filter(Boolean)
        .join(' · ');
    return base
        ? pickFree(base, takenTitles)
        : buildFallbackVariantTitle(takenTitles, existingCount);
};
