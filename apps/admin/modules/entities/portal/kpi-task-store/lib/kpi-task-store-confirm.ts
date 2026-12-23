import type { KpiTaskStoreReloadScope } from '../model';

/**
 * Подтверждение перечитки внутри страницы: кнопка только спрашивает,
 * перечитка ставится после «Перечитать» в окне подтверждения; «Отмена» и
 * закрытие окна ничего не ставят.
 */
export interface ReloadConfirmState {
    /** О какой перечитке спрашиваем сейчас; null — окно закрыто. */
    asking: KpiTaskStoreReloadScope | null;
}

export const RELOAD_CONFIRM_CLOSED: ReloadConfirmState = { asking: null };

/** Нажата кнопка перечитки — открыть подтверждение, ничего не ставя. */
export const askReload = (
    scope: KpiTaskStoreReloadScope,
): ReloadConfirmState => ({ asking: scope });

/** «Отмена» или закрытие окна. */
export const cancelReload = (): ReloadConfirmState => RELOAD_CONFIRM_CLOSED;

/** «Перечитать» в окне: закрыть его и сказать, какую перечитку ставить. */
export const confirmReload = (
    state: ReloadConfirmState,
): { next: ReloadConfirmState; run: KpiTaskStoreReloadScope | null } => ({
    next: RELOAD_CONFIRM_CLOSED,
    run: state.asking,
});
