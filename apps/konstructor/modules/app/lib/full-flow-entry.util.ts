import { appActions } from '../model/AppSlice';

/**
 * Что сделать при входе в полный поток: экспресс-счёт идёт — закончить его
 * (флаг снимается), иначе ничего.
 */
export const fullFlowEntryAction = (isExpressActive: boolean) =>
    isExpressActive ? appActions.expressInvoiceEnded() : null;
