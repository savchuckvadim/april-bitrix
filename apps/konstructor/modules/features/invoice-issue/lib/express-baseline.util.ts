export interface IssueBaselineInput {
    /** Экспресс-счёт начат и не закончен (флаг в сторе, ставит плитка «Счёт») */
    isExpressActive: boolean;
    /** Главная строка в памяти */
    hasMainRow: boolean;
}

/**
 * Есть ли у формы базовая сборка — сборка сделки на момент открытия. Строка,
 * собранная шагом «Параметры» экспресс-счёта, ею не считается: форма ведёт
 * себя как быстрый счёт в пустой сделке (план first, пометка «наполнение по
 * умолчанию», правки при уходе остаются). После первого выданного счёта флаг
 * снят, и следующая форма работает со сборкой как обычно.
 */
export const hasIssueBaseline = ({ isExpressActive, hasMainRow }: IssueBaselineInput): boolean =>
    hasMainRow && !isExpressActive;

export interface IssuePlanBuildInput {
    /** У формы есть базовая сборка: снята при открытии или записана (commit) */
    baselineHadBuild: boolean;
    /** Главная строка в памяти */
    hasMainRow: boolean;
    isExpressActive: boolean;
    /** На портале есть смарт «Варианты комплекта» */
    hasVariantSmart: boolean;
    variantRecordsCount: number;
    openVariantSmartId: number | null;
}

/**
 * План first выполним: без смарта вариантов, у сделки ещё нет вариантов (первый
 * заведётся) или вариант открыт (в него и запишется). Вариант есть, но закрыт —
 * first заканчивался бы «Вариант не создан» на каждой попытке.
 */
export const canIssueFirst = ({
    hasVariantSmart,
    variantRecordsCount,
    openVariantSmartId,
}: Pick<IssuePlanBuildInput, 'hasVariantSmart' | 'variantRecordsCount' | 'openVariantSmartId'>): boolean =>
    !hasVariantSmart || variantRecordsCount === 0 || openVariantSmartId !== null;

/**
 * Сборка для решения по плану. Пока экспресс-счёт ни разу не выдан и first
 * выполним, план — first, даже когда слепок уже записан (commit) и выдача
 * упала: повтор с изменённым телом снова пишет слепок, вариант и товары
 * сделки, а уход с формы правки не откатывает. Невыполним (вариант заведён и
 * закрыт) — строка в памяти уже сборка сделки, план как у обычной формы
 * (current или new-variant).
 */
export const issuePlanHadBuild = (input: IssuePlanBuildInput): boolean => {
    if (!input.isExpressActive) return input.baselineHadBuild;
    return canIssueFirst(input) ? false : input.baselineHadBuild || input.hasMainRow;
};
