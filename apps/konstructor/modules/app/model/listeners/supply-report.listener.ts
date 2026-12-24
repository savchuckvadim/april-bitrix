import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
// прямыми путями, мимо барреля: в бандл оболочки идут только действия и лёгкие thunk'и
import { selectDealInvoiceNumberForProvider } from '@/modules/entities/offer-document/lib/select-invoice';
import { snapshotActions } from '@/modules/entities/snapshot/model/SnapshotSlice';
import {
    flushSupplyFieldsToDeal,
    refreshSupplyInvoiceNumber,
    restoreSupplyDraft,
} from '@/modules/entities/supply-report-document/model/SupplyFieldThunk';
import { appActions } from '../AppSlice';
import type { AppDispatch, RootState } from '../store';

/** Типизированная регистрация: без `as unknown as` на каждом слушателе. */
const typed = (listenerMiddleware: ListenerMiddlewareInstance) =>
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>();

/**
 * Сменился номер счёта, положенный текущему поставщику, а форма отчёта открыта.
 * Проверка идёт на каждом действии: селектор считается, только если сменилось
 * то, из чего он берёт номер.
 */
const isSupplyInvoiceNumberChanged = (current: RootState, previous: RootState): boolean => {
    if (current.supplyReport.formStatus !== 'ready') return false;
    const isSourceSame =
        current.documentProvider.current === previous.documentProvider.current &&
        current.snapshot === previous.snapshot &&
        current.app.bitrix.deal === previous.app.bitrix.deal &&
        current.portal.current === previous.portal.current;
    return (
        !isSourceSame && selectDealInvoiceNumberForProvider(current) !== selectDealInvoiceNumberForProvider(previous)
    );
};

/**
 * Блок «Поставка» отчёта о поставке между открытиями сделки:
 * - слепок сделки или периода сервисного отдела разложен → его черновик
 *   заменяет текущий (слепок без черновика даёт пустой);
 * - сделка создана из компании → правленные до неё поля блока дописываются
 *   в неё;
 * - сменился номер счёта текущего поставщика (сменили поставщика, выдан счёт)
 *   → подставленный в открытую форму номер пересчитывается.
 */
export function setupSupplyReportListeners(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: snapshotActions.documentsRestored,
        effect: (action, listenerApi) => {
            listenerApi.dispatch(restoreSupplyDraft(action.payload.supplyReport ?? {}));
        },
    });
    typed(listenerMiddleware)({
        actionCreator: appActions.setDeal,
        effect: async (_action, listenerApi) => {
            await listenerApi.dispatch(flushSupplyFieldsToDeal());
        },
    });
    typed(listenerMiddleware)({
        predicate: (_action, current, previous) => isSupplyInvoiceNumberChanged(current, previous),
        effect: (_action, listenerApi) => {
            const previousNumber = selectDealInvoiceNumberForProvider(listenerApi.getOriginalState());
            listenerApi.dispatch(refreshSupplyInvoiceNumber(previousNumber));
        },
    });
}
