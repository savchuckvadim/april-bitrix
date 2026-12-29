/** Хвост отказа внутренних шагов («…, счёт не выставлен»): в общей фразе он уже сказан. */
const REFUSAL_TAIL = /[,.]\s*[сС]чёт не выставлен/gu;

/** Сделку создать не удалось: счёт не уходил. */
export const dealNotCreatedError = (reason: string): string => `Сделка не создана, счёт не выставлен: ${reason}`;

/** Чем кончилось создание сделки, которого форма не дождалась. */
export interface LateDealCreation {
    /** Ошибка, которую показывает форма */
    error: string | null;
    /** Текст «создание ещё идёт» */
    pendingText: string;
    hasDeal: boolean;
    /** Причина, если отправка сделки закончилась сбоем */
    failure: string | null;
}

/**
 * «Создание ещё идёт» сменяется итогом само: сделка появилась — ошибки больше
 * нет, не создалась — причина. Остальные ошибки формы остаются как есть.
 */
export const lateDealCreationError = ({ error, pendingText, hasDeal, failure }: LateDealCreation): string | null => {
    if (error !== pendingText) return error;
    if (hasDeal) return null;
    return failure === null ? error : dealNotCreatedError(failure);
};

/**
 * Сделку эта же отправка создала, а счёт не выставился: менеджер видит, что
 * сделка уже есть (повтор пойдёт в неё) и почему нет счёта.
 */
export const createdDealInvoiceError = (error: string): string =>
    `Сделка создана, счёт не выставлен: ${error.replace(REFUSAL_TAIL, '').trim()}`;
