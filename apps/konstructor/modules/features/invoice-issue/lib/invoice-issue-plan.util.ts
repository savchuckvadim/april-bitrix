/**
 * Как форма «Выставить счёт» обходится со сборкой сделки.
 *  - first: у сделки нет варианта, в котором сборка живёт (быстрый счёт в пустой
 *    сделке или старая сделка без вариантов): слепок, первый вариант, счёт,
 *    товары сделки фоном.
 *  - current: счёт по набору открытого варианта «как есть», вариант не меняется.
 *    Если сборка в памяти разошлась с записью варианта, перед счётом пишется слепок.
 *  - update-current: правки формы становятся сборкой открытого варианта (как
 *    правка на «Ценах» с сохранением): слепок и запись варианта ждутся до
 *    запроса, счёт привязан к этому варианту.
 *  - new-variant: правки уходят в новый вариант, счёт привязан к нему; прежний
 *    вариант остаётся нетронутым.
 */
export type InvoiceIssuePlan = 'first' | 'current' | 'update-current' | 'new-variant';

/**
 * Выбор менеджера, когда открытый вариант правили в форме: изменить его
 * (главная кнопка) или сохранить правки новым вариантом (второстепенная).
 */
export type DirtyVariantChoice = 'update-current' | 'new-variant';

export interface InvoiceIssuePlanInput {
    /** Главная строка была в сборке при открытии формы */
    hadBuild: boolean;
    /** На портале есть смарт «Варианты комплекта» */
    hasVariantSmart: boolean;
    openVariantSmartId: number | null;
    /**
     * Незавершённый вариант, чья запись равна живой сборке: когда открытого
     * варианта нет, счёт привязывается к нему.
     */
    matchedVariantSmartId: number | null;
    variantRecordsCount: number;
    /** Менеджер начал «Новый вариант» и ещё не сохранил новую сборку */
    isNewVariantPending: boolean;
    /** Строки в форме отличаются от сборки на момент открытия */
    isDirty: boolean;
    /**
     * Открытый вариант в финальной стадии (Успех, Отклонён, Не состоялся),
     * открыт вручную: менять его нельзя, правки уходят только новым вариантом.
     */
    isOpenVariantFinal?: boolean;
    /**
     * Какой кнопкой открытый вариант с правками выставляется: явный выбор
     * менеджера, сам не меняется. По умолчанию — главная кнопка, «изменить текущий».
     */
    dirtyChoice?: DirtyVariantChoice;
}

/**
 * Решение по сборке. Без смарта вариантов правки счёту не мешают: он выставляется
 * как есть, без вариантов. Открытый вариант правили в форме — решает выбор
 * менеджера (изменить текущий или новый вариант); вариант в финальной стадии
 * не меняется, правки уходят новым вариантом. Варианты есть, но ни один не
 * открыт: счёт идёт к совпавшему варианту, без совпадения сборка становится
 * новым вариантом.
 */
export const decideIssuePlan = (input: InvoiceIssuePlanInput): InvoiceIssuePlan => {
    if (!input.hadBuild) return 'first';
    if (!input.hasVariantSmart) return 'current';
    if (input.openVariantSmartId !== null) {
        if (!input.isDirty) return 'current';
        return input.isOpenVariantFinal ? 'new-variant' : (input.dirtyChoice ?? 'update-current');
    }
    if (input.variantRecordsCount === 0 || input.isNewVariantPending) return 'first';
    return input.matchedVariantSmartId !== null ? 'current' : 'new-variant';
};

/**
 * Есть ли выбор «изменить текущий / новый вариант»: открытый вариант правили в
 * форме, и он не в финальной стадии. Только тогда у формы две кнопки.
 */
export const hasDirtyVariantChoice = (input: InvoiceIssuePlanInput): boolean =>
    input.hadBuild &&
    input.hasVariantSmart &&
    input.openVariantSmartId !== null &&
    input.isDirty &&
    !input.isOpenVariantFinal;

/** Счёт идёт к уже существующему варианту (открытому или совпавшему), без нового. */
export const isCurrentVariantPlan = (plan: InvoiceIssuePlan): boolean =>
    plan === 'current' || plan === 'update-current';

/** Вариант, к которому привязывается счёт при плане current; null — счёт без варианта. */
export const currentTargetVariant = (input: InvoiceIssuePlanInput): number | null =>
    input.openVariantSmartId ?? input.matchedVariantSmartId;

/** Второстепенная кнопка выбора: правки — в новый вариант, прежний не трогается. */
export const NEW_VARIANT_SUBMIT_LABEL = 'Сохранить как новый вариант и выставить';

/**
 * Подпись главной кнопки по решению. Экспресс-счёт из компании без сделки
 * называет, что кнопка сделает сначала: создаст сделку.
 */
export const issueSubmitLabel = (plan: InvoiceIssuePlan, willCreateDeal = false): string => {
    if (willCreateDeal) return 'Создать сделку и выставить счёт';
    if (plan === 'update-current') return 'Изменить текущий вариант и выставить';
    return plan === 'new-variant' ? NEW_VARIANT_SUBMIT_LABEL : 'Выставить счёт';
};

/** Подпись кнопки, пока идёт отправка. */
export const issueSubmittingLabel = (willCreateDeal: boolean): string =>
    willCreateDeal ? 'Создаю сделку и счёт…' : 'Выставляю счёт…';

/**
 * Уход с формы без счёта откатывает правки к базовой сборке: всем планам,
 * кроме first — у быстрого счёта в пустой сделке и у экспресс-счёта до первой
 * выдачи строки формы и есть сборка сделки.
 */
export const revertsOnLeave = (plan: InvoiceIssuePlan): boolean => plan !== 'first';

/** Правки в форме можно отменить: есть к чему вернуться и они есть. */
export const canRevertChanges = (plan: InvoiceIssuePlan, hadBuild: boolean, isDirty: boolean): boolean =>
    hadBuild && isDirty && plan !== 'first';
