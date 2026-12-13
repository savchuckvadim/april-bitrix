import type { RootState } from '@/modules/app/model/store';
import type { DigestMetricCode } from '@/modules/entities/digest/lib/digest-catalog';

/** «Разборы звонков»: бейджи и пункты методики, добавленные в панель (id). */
export const selectCallsListExtraBadges = (state: RootState): string[] =>
    state.uiSettings.callsListExtraBadges;

/** «Дайджест»: скрытые колонки таблицы «По сотрудникам». */
export const selectDigestHiddenColumns = (state: RootState): DigestMetricCode[] =>
    state.uiSettings.digestHiddenColumns;
