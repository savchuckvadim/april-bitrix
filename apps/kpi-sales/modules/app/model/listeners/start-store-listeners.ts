import { ListenerMiddlewareInstance } from '@reduxjs/toolkit';

import { startReportFlowListeners } from '@/modules/feature/report-flow/model/listeners';
import { startUserReportAppListener } from '@/modules/entities/user-report/model/listeners/app.listener';
import { startMergedFilterListeners } from '@/modules/feature/merged-kpi-calling-report/model/listeners/merged-filter.listener';
import { startUiSettingsSyncListeners } from '@/modules/feature/ui-settings/model/listeners/ui-settings-sync.listener';
import { startFinanceWsListener } from '@/modules/entities/finance/model/listeners/finance-ws.listener';
import { startFinanceRefetchListener } from '@/modules/entities/finance/model/listeners/finance-refetch.listener';
import { startAirtimeWsListener } from '@/modules/entities/airtime/model/listeners/airtime-ws.listener';
import { startReportTypeAppListener } from '@/modules/feature/report-widget-type/model/ReportTypeAppListener';
import { startReportLinksListener } from '@/modules/feature/report-links/model/listeners/report-links.listener';
import { startSharePresenceListener } from '@/modules/feature/report-links/model/listeners/share-presence.listener';
import { startReportAwardsListener } from '@/modules/feature/report-awards/model/listeners/awards.listener';
import { startAiFlagsListener } from '@/modules/feature/ai-flags/model/listeners/ai-flags.listener';
import { startAiRefetchListener } from '@/modules/entities/ai-analytics/model/listeners/ai-refetch.listener';
import { startAiWsListener } from '@/modules/entities/ai-analytics/model/listeners/ai-ws.listener';
import { startDigestWsListener } from '@/modules/entities/digest/model/listeners/digest-ws.listener';
import { startPortalViewListener } from '@/modules/feature/portal-view/model/listeners/portal-view.listener';
import { startReportSnapshotListeners } from '@/modules/feature/report-snapshot/model/listeners';
import { startFirstLoadMetricsListener } from './first-load-metrics.listener';
import type { AppDispatch, RootState, ThunkExtraArgument } from '../store';

type AppListenerMiddleware = ListenerMiddlewareInstance<
    RootState,
    AppDispatch,
    ThunkExtraArgument
>;

/**
 * Единая точка регистрации listeners (реакции «X случилось → сделать Y»).
 * Цепочка загрузки: setAppData → структура отделов ∥ сохранённый фильтр →
 * применение фильтра → отчёт + статистика звонков. Thunks о слушателях не знают.
 */
export function startStoreListeners(listenerMiddleware: AppListenerMiddleware) {
    // Замер первой загрузки: только читает действия, сам ничего не шлёт в стор.
    startFirstLoadMetricsListener(listenerMiddleware);
    startReportTypeAppListener(listenerMiddleware);
    startUserReportAppListener(listenerMiddleware);

    startReportFlowListeners(listenerMiddleware);
    // Последние цифры из браузера: показ при запросе нового ключа, запись
    // по свежему ответу (отчёт, звонки, дайджест).
    startReportSnapshotListeners(listenerMiddleware);
    startMergedFilterListeners(listenerMiddleware);
    startReportAwardsListener(listenerMiddleware);
    startReportLinksListener(listenerMiddleware);
    startSharePresenceListener(listenerMiddleware);
    startFinanceWsListener(listenerMiddleware);
    startFinanceRefetchListener(listenerMiddleware);
    startAirtimeWsListener(listenerMiddleware);
    // AI-аналитика: портальный флаг (settings/get), освежение секций и
    // WS-события очереди обзора (done → повторный POST по requestKey).
    startAiFlagsListener(listenerMiddleware);
    startAiRefetchListener(listenerMiddleware);
    startAiWsListener(listenerMiddleware);
    // Дневной дайджест: WS-события очереди (done несёт данные, error — текст).
    startDigestWsListener(listenerMiddleware);
    // Портальный вид отчёта (скрытые вкладки, графики, главные бейджи,
    // поддержка): настройки грузятся один раз после setAppData.
    startPortalViewListener(listenerMiddleware);
    // Синк UI-настроек регистрируется последним: его гидратация должна
    // перекрывать доменные дефолты (например, тип отчёта).
    startUiSettingsSyncListeners(listenerMiddleware);
}
