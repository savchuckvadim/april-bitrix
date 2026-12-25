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
    isExpressActive: boolean;
}

/**
 * Сборка для решения по плану. Пока экспресс-счёт ни разу не выдан, план —
 * first, даже когда слепок уже записан (commit) и выдача упала: повтор с
 * изменённым телом снова пишет слепок, вариант и товары сделки, а уход с формы
 * правки не откатывает.
 */
export const issuePlanHadBuild = ({ baselineHadBuild, isExpressActive }: IssuePlanBuildInput): boolean =>
    baselineHadBuild && !isExpressActive;
