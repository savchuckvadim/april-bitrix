import type { RootState } from '@/modules/app/model/store';
import { selectClientType } from '@/modules/entities/deal';
import { getComplectVariantPbxSmartEntityId } from '@/modules/entities/portal';
import { resolveInvoiceDefaults } from '@/modules/entities/offer-document';
import { findMainRow } from '@/modules/entities/row-set';
// прямой путь, мимо барреля: селектор читают блокеры и слушатели оболочки
import { selectCurrentRequisiteInn } from '@/modules/entities/client-inn/model/selectors';
import { invoiceIssueBlocker } from '../lib/invoice-issue-blocker.util';
import { isNothingChosen, type SetsChoice } from '../lib/invoice-sets-choice.util';

/** На портале есть смарт «Варианты комплекта». */
export const selectHasVariantSmart = (state: RootState): boolean =>
    Boolean(getComplectVariantPbxSmartEntityId(state.portal.current));

/** Почему счёт сейчас не выставить; null — можно. */
export const selectInvoiceIssueBlocker = (state: RootState, choice: SetsChoice): string | null =>
    invoiceIssueBlocker({
        hasDomain: Boolean(state.app.domain),
        dealId: state.app.dealId,
        companyId: Number(state.app.bitrix.company?.ID) || 0,
        hasMainRow: Boolean(findMainRow(state.rowSet.general)),
        regionCode: state.rowSet.context.regionCode,
        hasProvider: Boolean(state.documentProvider.current),
        clientType: selectClientType(state),
        requisiteInn: selectCurrentRequisiteInn(state),
        isNothingChosen: isNothingChosen(choice, state.rowSet.alternative),
        isVariantsBusy: state.complectVariant.isBusy,
        isVariantsFailed: selectHasVariantSmart(state) && state.complectVariant.status === 'error',
        isSnapshotFailed: state.snapshot.status === 'error',
        isDealSending: state.dealSend.status === 'sending',
    });

/**
 * Номер счёта для поля формы, как у КП: из экрана КП, если менеджер его там
 * открывал, иначе из поля сделки «номер счёта». Номера нет: пусто, сервер
 * возьмёт номер у нумератора поставщика. Менеджер сменил поставщика — номер
 * сделки взят у прежнего и не подставляется. Запросов нет.
 */
export const selectInitialInvoiceNumber = (state: RootState): string => {
    const { offerDocument, app, portal } = state;
    // номер выданного в этой сессии счёта: отдельное поле, умолчания экрана КП его не трогают
    if (offerDocument.lastIssuedInvoiceNumber) return offerDocument.lastIssuedInvoiceNumber;
    const stored = offerDocument.invoice.invoiceNumber.trim();
    if (offerDocument.initialized || stored || offerDocument.dealInvoiceNumberStale) return stored;
    return resolveInvoiceDefaults({
        deal: app.bitrix.deal,
        dealFields: portal.current?.bitrixDeal?.bitrixfields ?? null,
    }).invoiceNumber;
};
