import type { RootState } from '@/modules/app/model/store';
import { getComplectVariantPbxSmartEntityId } from '../../portal';
import { findMainRow } from '../../row-set/lib/set/set-ops.util';
import { selectIsServiceSmartMode } from '../../service-offer/model/ServiceOfferSlice';
import { shouldCreateVariantOnSave } from '../lib/auto-variant.util';

/** У сборки ещё нет своего варианта, и ближайшее сохранение его заведёт (shouldCreateVariantOnSave). */
export const selectIsVariantAwaited = (state: RootState): boolean => {
    const variants = state.complectVariant;
    return shouldCreateVariantOnSave({
        hasSmart: Boolean(getComplectVariantPbxSmartEntityId(state.portal.current)),
        dealId: state.app.dealId,
        isListReady: variants.status === 'ready',
        recordsCount: variants.records.length,
        openVariantSmartId: variants.openVariantSmartId,
        isBusy: variants.isBusy,
        isNewVariantPending: variants.isNewVariantPending,
        hasMainRow: Boolean(findMainRow(state.rowSet.general)),
        isServiceSmartMode: selectIsServiceSmartMode(state),
    });
};
