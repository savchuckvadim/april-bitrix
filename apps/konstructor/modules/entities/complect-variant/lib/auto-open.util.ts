/**
 * Кандидат на открытие при входе без выбора: подсказка «открывали в прошлый
 * раз», если такой вариант есть в списке, иначе единственный вариант сделки.
 * Больше никого не разбираем: сравнение сборки (isSameBuild) делается только
 * для кандидата, а закрыт ли он, выясняется позже, когда придут стадии из Битрикса.
 */
export const pickEntryCandidate = (
    variantSmartIds: readonly (number | null)[],
    lastOpenVariantSmartId: number | null,
): number | null => {
    if (lastOpenVariantSmartId !== null && variantSmartIds.includes(lastOpenVariantSmartId)) {
        return lastOpenVariantSmartId;
    }
    const [only] = variantSmartIds;
    return variantSmartIds.length === 1 && only !== undefined ? only : null;
};
