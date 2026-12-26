export interface DefaultCompositionInput {
    /** Форма подготовлена: базовая сборка снята */
    isReady: boolean;
    /** Сборка у сделки была при открытии формы */
    hadBuild: boolean;
    hasMainRow: boolean;
    /** Признак `compositionReviewed` в контексте сборки */
    reviewState: boolean | undefined;
}

/**
 * Ставить ли пометку «наполнение по умолчанию»: только когда строку собрали в
 * самой форме быстрого счёта (сборки при открытии не было) и пометки ещё нет.
 * Сборка, пришедшая вместе со сделкой, пометки не получает. Наполнение уже
 * смотрели (экран «Комплект» или окно наполнения ставят `true`), — тоже нет:
 * экспресс-счёт после возврата с «Комплекта» не называет его «по умолчанию».
 */
export const shouldMarkDefaultComposition = ({
    isReady,
    hadBuild,
    hasMainRow,
    reviewState,
}: DefaultCompositionInput): boolean => isReady && !hadBuild && hasMainRow && reviewState === undefined;
