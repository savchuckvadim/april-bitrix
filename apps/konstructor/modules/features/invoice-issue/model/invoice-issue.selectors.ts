import type { RootState } from '@/modules/app/model/store';
import { rejectedVariantBlocker } from '@/modules/entities/complect-variant';
import { selectClientType } from '@/modules/entities/deal';
import { getComplectVariantPbxSmartEntityId } from '@/modules/entities/portal';
import {
    isNumberOfProvider,
    selectDealInvoiceDate,
    selectDealInvoiceNumberForProvider,
    selectOfferInvoice,
} from '@/modules/entities/offer-document';
import { findMainRow } from '@/modules/entities/row-set';
import { selectIsServiceSmartMode } from '@/modules/entities/service-offer';
// прямой путь, мимо барреля: селектор читают блокеры и слушатели оболочки
import { selectCurrentRequisiteInn } from '@/modules/entities/client-inn/model/selectors';
import { invoiceIssueBlocker, isDealSendBlockingInvoice } from '../lib/invoice-issue-blocker.util';
import { isNothingChosen, type SetsChoice } from '../lib/invoice-sets-choice.util';
import { selectIsInvoiceClosedByErrors } from './composition-errors.selector';

/**
 * Счёт привязывается к варианту комплекта: на портале есть смарт «Варианты
 * комплекта». Варианты сделки отдела сервиса — это действующий комплект, поэтому
 * счёт следующего периода идёт без варианта и прежних счетов не трогает.
 */
export const selectHasVariantSmart = (state: RootState): boolean =>
    Boolean(getComplectVariantPbxSmartEntityId(state.portal.current)) && !selectIsServiceSmartMode(state);

/** Открытый вариант, к которому относится счёт; у счёта без вариантов — null. */
export const selectInvoiceOpenVariantId = (state: RootState): number | null =>
    selectHasVariantSmart(state) ? state.complectVariant.openVariantSmartId : null;

/**
 * Форма сама создаст сделку («Создать сделку и выставить счёт»): идёт
 * экспресс-счёт, конструктор открыт из компании, сделки ещё нет, и это
 * известно точно (поиск открытой сделки компании прошёл). Неизвестно —
 * сделку форма не создаёт: рядом могла бы оказаться вторая открытая.
 */
export const selectWillCreateDealForInvoice = (state: RootState): boolean =>
    state.app.expressInvoice &&
    state.app.dealId === null &&
    state.app.companyDealAbsent &&
    Boolean(state.app.bitrix.company?.ID);

/** Почему счёт сейчас не выставить; null — можно. */
export const selectInvoiceIssueBlocker = (state: RootState, choice: SetsChoice): string | null =>
    invoiceIssueBlocker({
        hasDomain: Boolean(state.app.domain),
        dealId: state.app.dealId,
        canCreateDeal: selectWillCreateDealForInvoice(state),
        companyId: Number(state.app.bitrix.company?.ID) || 0,
        hasMainRow: Boolean(findMainRow(state.rowSet.general)),
        hasCompositionErrors: selectIsInvoiceClosedByErrors(state),
        regionCode: state.rowSet.context.regionCode,
        hasProvider: Boolean(state.documentProvider.current),
        clientType: selectClientType(state),
        requisiteInn: selectCurrentRequisiteInn(state),
        isNothingChosen: isNothingChosen(choice, state.rowSet.alternative),
        isVariantsBusy: state.complectVariant.isBusy,
        isVariantsFailed: selectHasVariantSmart(state) && state.complectVariant.status === 'error',
        rejectedVariant: rejectedVariantBlocker(state),
        isSnapshotFailed: state.snapshot.status === 'error',
        isDealSending: isDealSendBlockingInvoice(state.dealSend),
    });

/** Срок оплаты с экрана КП, а если он пуст — из поля сделки. Запросов нет. */
export const selectDealPayDate = (state: RootState): string =>
    selectOfferInvoice(state).invoiceDate.trim() || selectDealInvoiceDate(state);

/**
 * Номер счёта для поля формы, как у КП: из экрана КП, если менеджер его там
 * открывал, иначе из поля сделки «номер счёта». Номера нет: пусто, сервер
 * возьмёт номер у нумератора поставщика. Каждый номер помнит своего
 * поставщика: номер другого поставщика не подставляется, вернули того
 * поставщика — подставляется снова. Запросов нет.
 */
export const selectInitialInvoiceNumber = (state: RootState): string => {
    const { offerDocument } = state;
    const providerId = state.documentProvider.current?.id ?? null;
    // номер выданного в этой сессии счёта: отдельное поле, умолчания экрана КП его не трогают
    if (
        offerDocument.lastIssuedInvoiceNumber &&
        isNumberOfProvider(offerDocument.lastIssuedInvoiceProviderId, providerId)
    ) {
        return offerDocument.lastIssuedInvoiceNumber;
    }
    const stored = selectOfferInvoice(state).invoiceNumber.trim();
    if (offerDocument.initialized || stored) return stored;
    return selectDealInvoiceNumberForProvider(state);
};
