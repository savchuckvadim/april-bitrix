import type { RootState } from '@/modules/app/model/store';
import { withVariantsSmart } from '../../../offer-document/lib/__fixtures__/variants-state';

/** «Новый вариант» нажат и собран: элемент смарта ему заведёт ближайшее сохранение сделки. */
export const withPendingVariant = (state: RootState): RootState => ({
    ...withVariantsSmart(state),
    complectVariant: { ...state.complectVariant, isNewVariantPending: true },
});
