import type { RootState } from '@/modules/app/model/store';
// Прямые пути, не барели: те тянут UI.
import { selectAccessContext } from '@/modules/app/lib/access/use-access';
import { checkAccess, EAccessFeature } from '@/modules/shared/access';

/**
 * Есть ли у зрителя колонка «Эфирное время» в объединённом отчёте:
 * настройка портала и доступ к эфирному времени команды (как у блока
 * «Эфирное время»).
 */
export const selectMergedAirtimeEnabled = (state: RootState): boolean =>
    state.portalView.view.airtimeMerged &&
    checkAccess(EAccessFeature.AIRTIME_TEAM, selectAccessContext(state));
