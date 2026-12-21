import type { RootState } from '@/modules/app/model/store';
import { getComplectVariantPbxSmartEntityId } from '@/modules/entities/portal';

/** На портале есть смарт «Варианты комплекта»: нет — вкладка показывает один плоский список. */
export const selectHasVariantSmart = (state: RootState): boolean =>
    Boolean(getComplectVariantPbxSmartEntityId(state.portal.current));
