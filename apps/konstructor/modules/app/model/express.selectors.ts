import { selectInvoicesEnabled } from '@/modules/entities/app-settings';
import { getComplectVariantPbxSmartEntityId } from '@/modules/entities/portal';
import type { ExpressStartInput } from '@/modules/shared/lib/routing';
import type { RootState } from './store';

/**
 * Что решает экспресс-счёт: счета портала, сделка, флаг экспресса и сохранённая
 * сборка сделки (слепок, варианты, идущие записи). Новый объект на каждый
 * вызов: читать через useAppSelector(…, shallowEqual).
 */
export const selectExpressStartInput = (state: RootState): ExpressStartInput => ({
    settings: state.appSettings.status,
    invoicesEnabled: selectInvoicesEnabled(state),
    hasDeal: state.app.dealId !== null,
    isCompanyDealAbsent: Boolean(state.app.bitrix.company?.ID) && state.app.companyDealAbsent,
    isExpressActive: state.app.expressInvoice,
    snapshot: state.snapshot.status,
    snapshotSaved: state.snapshot.savedInSession,
    isSaving: state.snapshot.saveStatus === 'saving' || state.dealSend.status === 'sending',
    isSaveFailed: state.snapshot.saveStatus === 'error' || state.dealSend.status === 'error',
    portal: state.portal.status,
    hasVariantSmart: Boolean(getComplectVariantPbxSmartEntityId(state.portal.current)),
    variants: state.complectVariant.status,
    variantRecordsCount: state.complectVariant.records.length,
});
