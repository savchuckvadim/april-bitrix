import type { RootState } from '@/modules/app/model/store';
// прямым путём: баррель тянет UI, а селектор читает и лёгкая плитка «Счёт»
import { selectBuildErrors } from '@/modules/features/build-errors/model/build-errors.selectors';

/**
 * Счёт закрыт ошибками состава (строгость «не пропускать»). Экспресс-счёт и
 * быстрый счёт с наполнением по умолчанию не держим: наполнение в них не
 * выбирают, а у большинства комплектов оно до эталона не добирает.
 */
export const selectIsInvoiceClosedByErrors = (state: RootState): boolean =>
    !state.app.expressInvoice &&
    state.rowSet.context.compositionReviewed !== false &&
    selectBuildErrors(state).some(error => error.closesSteps);
