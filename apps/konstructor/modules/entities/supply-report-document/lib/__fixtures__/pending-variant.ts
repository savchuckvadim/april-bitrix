import type { RootState } from '@/modules/app/model/store';
import { PBX_SMART_TYPE } from '../../../portal/model/dto';

/** «Новый вариант» нажат и собран: элемент смарта ему заведёт ближайшее сохранение сделки. */
export const withPendingVariant = (state: RootState): RootState => ({
    ...state,
    portal: {
        ...state.portal,
        current: {
            ...state.portal.current,
            smarts: [{ type: PBX_SMART_TYPE.COMPLECT_VARIANT, entityTypeId: 1050 }],
        } as unknown as RootState['portal']['current'],
    },
    complectVariant: { ...state.complectVariant, isNewVariantPending: true },
});
