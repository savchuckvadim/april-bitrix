import { isSameBuild, type BuildLike } from '@/modules/entities/complect-variant';

export interface VariantCandidate {
    variantSmartId: number | null;
    /** Сборка из записи варианта; запись не разбирается — null */
    build: BuildLike | null;
    /** Стадия варианта итоговая (успех, отклонён, не состоялся) */
    isFinal: boolean;
}

/**
 * Вариант, которому равна живая сборка: стадия не итоговая и состав совпал.
 * Нужен, когда открытого варианта нет, а варианты у сделки есть: счёт
 * привязывается к такому варианту, а не к новому. Совпал ровно один — привязка;
 * два и больше одинаковых — угадывать нельзя, сборка станет новым вариантом.
 */
export const findMatchingVariant = (candidates: readonly VariantCandidate[], live: BuildLike): number | null => {
    const matches = candidates.filter(
        candidate =>
            candidate.variantSmartId !== null &&
            !candidate.isFinal &&
            candidate.build !== null &&
            isSameBuild(candidate.build, live),
    );
    return matches.length === 1 ? matches[0]!.variantSmartId : null;
};

/**
 * Сборка в памяти разошлась с записью открытого варианта: перед счётом нужен
 * слепок, чтобы вариант и счёт совпадали. Запись не разбирается — расхождения нет.
 */
export const liveDiffersFromRecord = (recordBuild: BuildLike | null, live: BuildLike): boolean =>
    recordBuild !== null && !isSameBuild(recordBuild, live);
