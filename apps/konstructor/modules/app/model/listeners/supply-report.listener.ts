import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
// прямыми путями, мимо барреля: в бандл оболочки идут только действия и лёгкие thunk'и
import { selectDealInvoiceNumberForProvider } from '@/modules/entities/offer-document/lib/select-invoice';
import { normalizeKeptFields } from '@/modules/entities/contract-document/lib/kept-fields.util';
import { contractDocumentActions } from '@/modules/entities/contract-document/model/ContractDocumentSlice';
import { flushPendingPeriodFields } from '@/modules/entities/service-offer/model/PeriodFieldThunk';
import { printedCompanyValuesOf } from '@/modules/entities/supply-report-document/lib/supply-company-values.util';
import { supplyReportActions } from '@/modules/entities/supply-report-document/model/SupplyReportSlice';
import { serviceOfferActions } from '@/modules/entities/service-offer/model/ServiceOfferSlice';
import { selectOpenPeriod } from '@/modules/entities/service-offer/model/period-fields.selectors';
import { snapshotActions } from '@/modules/entities/snapshot/model/SnapshotSlice';
import {
    flushSupplyFields,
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
        current.serviceOffer === previous.serviceOffer &&
        current.portal.current === previous.portal.current;
    return (
        !isSourceSame && selectDealInvoiceNumberForProvider(current) !== selectDealInvoiceNumberForProvider(previous)
    );
};

/**
 * Документы сделки между её открытиями:
 * - слепок сделки или периода сервисного отдела разложен → его черновик блока
 *   «Поставка» и поля договора, которых нет на портале, заменяют текущие (слепок
 *   без них даёт пустые);
 * - сделка создана из компании → правленные до неё поля блока дописываются
 *   в неё;
 * - создан элемент следующего периода → введённое до него уходит в этот элемент;
 * - сменился номер счёта текущего поставщика (сменили поставщика, выдан счёт)
 *   → подставленный в открытую форму номер пересчитывается;
 * - сменилось поле компании, которое печатает отчёт (блок «Клиент», чипы шапки)
 *   → готовый отчёт устарел.
 */
export function setupSupplyReportListeners(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: snapshotActions.documentsRestored,
        effect: (action, listenerApi) => {
            listenerApi.dispatch(restoreSupplyDraft(action.payload.supplyReport ?? {}));
            listenerApi.dispatch(contractDocumentActions.keptFieldsRestored(normalizeKeptFields(action.payload.contractFields)));
        },
    });
    typed(listenerMiddleware)({
        actionCreator: appActions.setDeal,
        effect: async (_action, listenerApi) => {
            await listenerApi.dispatch(flushSupplyFields());
        },
    });
    typed(listenerMiddleware)({
        actionCreator: serviceOfferActions.setSmartId,
        effect: async (action, listenerApi) => {
            // номер элемента приходит с каждой отправкой: дописывать нужно только в созданный
            if (!action.payload || listenerApi.getOriginalState().serviceOffer.smartId === action.payload) return;
            await listenerApi.dispatch(flushPendingPeriodFields());
            if (selectOpenPeriod(listenerApi.getState()) === 'smart') await listenerApi.dispatch(flushSupplyFields());
        },
    });
    typed(listenerMiddleware)({
        predicate: (_action, current, previous) => isSupplyInvoiceNumberChanged(current, previous),
        effect: (_action, listenerApi) => {
            const previousNumber = selectDealInvoiceNumberForProvider(listenerApi.getOriginalState());
            listenerApi.dispatch(refreshSupplyInvoiceNumber(previousNumber));
        },
    });
    typed(listenerMiddleware)({
        predicate: (action, current, previous) =>
            appActions.patchCompany.match(action) && printedCompanyValuesOf(current) !== printedCompanyValuesOf(previous),
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(supplyReportActions.generateStale());
        },
    });
}
