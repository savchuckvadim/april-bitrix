import type { RootState } from '@/modules/app/model/store';
import { getComplectVariantPbxSmartEntityId } from '@/modules/entities/portal';

/**
 * Варианты доступны: на портале есть смарт вариантов и открыта сделка. Без
 * сделки (работа из компании) вариантам некуда записываться, поэтому панель и
 * кнопки не показываются.
 */
export const selectVariantsAvailable = (state: RootState): boolean =>
    Boolean(getComplectVariantPbxSmartEntityId(state.portal.current)) &&
    state.app.dealId !== null;
