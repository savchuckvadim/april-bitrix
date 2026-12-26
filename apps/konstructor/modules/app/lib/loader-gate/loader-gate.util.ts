/**
 * Сколько экран загрузки ждёт выравнивание вкладки карточки после того, как
 * приложение готово. Выравнивание стартует сразу после `Bitrix.start` и
 * обычно успевает раньше приложения; не успело — заканчивается уже на
 * открытом экране.
 */
export const LOADER_HOLD_AFTER_READY_MS = 800;

export interface LoaderGateInput {
    /** Приложение готово показать экран (или гейт-экран ошибки старта). */
    isAppReady: boolean;
    /** Идёт выравнивание вкладки карточки при входе. */
    isAligning: boolean;
    /** С готовности приложения прошло `LOADER_HOLD_AFTER_READY_MS`. */
    isHoldExpired: boolean;
}

/**
 * Экран загрузки снят. Приложение не готово — ждём его, сколько бы ни шло
 * выравнивание. Готово — выравнивание может придержать экран загрузки, пока
 * не вышел предел ожидания.
 */
export const isLoaderReleased = ({
    isAppReady,
    isAligning,
    isHoldExpired,
}: LoaderGateInput): boolean => isAppReady && (!isAligning || isHoldExpired);

/**
 * Заводит предел ожидания: приложение готово, предел ещё не выходил — через
 * `LOADER_HOLD_AFTER_READY_MS` зовёт `onExpire`. Возвращает отмену; заводить
 * нечего (приложение не готово или предел уже вышел) — undefined.
 */
export const scheduleLoaderHold = (
    { isAppReady, isHoldExpired }: Pick<LoaderGateInput, 'isAppReady' | 'isHoldExpired'>,
    onExpire: () => void,
): (() => void) | undefined => {
    if (!isAppReady || isHoldExpired) return undefined;
    const timer = setTimeout(onExpire, LOADER_HOLD_AFTER_READY_MS);
    return () => clearTimeout(timer);
};
