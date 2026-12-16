import { isAnyOf, ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import type { AppDispatch, RootState, ThunkExtraArgument } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics';
import {
    buildConversionResult,
    conversionsActions,
    getDatasetForScope,
} from '@/modules/feature/report-conversions';
import { portalViewActions } from '@/modules/feature/portal-view/model/portal-view-slice';
import { selectIndicatorLabeler } from '@/modules/feature/portal-view/model/portal-view.selectors';
import {
    selectCallingsSourceStatus,
    selectEventsSourceStatus,
} from '@/modules/feature/report-flow/model/report-source-status.selectors';
import { reportAwardsActions } from '../report-awards-slice';
import { buildAwards } from '../../lib/build-awards.util';

/**
 * Награды-фича: слушает данные ДРУГИХ отчётов (KPI/звонки) и конфиг
 * конверсий; на каждое обновление пересчитывает командную конверсию
 * (merged, БЕЗ локального фильтра выбора — награды по всей команде) и
 * раскладывает награды per-user в reportAwards. UI только читает.
 * Подписи шагов — со своими названиями портала, поэтому пересчёт и на
 * загрузку/сохранение настроек вида.
 *
 * Событие редкое (загрузка отчёта / смена цепочки), дебаунс не нужен;
 * гард на пустой отчёт очищает награды. Командная конверсия читает и
 * события, и звонки: пока хоть один источник не готов (грузится, запрос
 * запланирован или упал), награды не считаются — по пустым звонкам вышли бы
 * чужие «чемпионы» и «зоны роста»; посчитаются, когда придут оба.
 */
export const startReportAwardsListener = (
    listener: ListenerMiddlewareInstance<
        RootState,
        AppDispatch,
        ThunkExtraArgument
    >,
) => {
    listener.startListening({
        matcher: isAnyOf(
            reportActions.setFetchedReport,
            callingStatisticsActions.setFetched,
            // Данные очищены под запрос нового периода/состава: награды
            // прежнего не должны висеть до ответа.
            reportActions.clearReportData,
            callingStatisticsActions.clearData,
            conversionsActions.setWidgetConfig,
            portalViewActions.loaded,
            portalViewActions.saved,
            portalViewActions.publicLabelsApplied,
        ),
        effect: async (_action, { dispatch, getState }) => {
            const state = getState();
            const report = state.report.report;
            const isReady =
                selectEventsSourceStatus(state) === 'ready' &&
                selectCallingsSourceStatus(state) === 'ready';
            if (!report.length || !isReady) {
                dispatch(reportAwardsActions.setAwards({}));
                return;
            }

            const callings = state.callingStatistics.items ?? [];
            const config = state.conversions.widget.merged;
            // Без mergedSelection: награды считаем по всей команде.
            const dataset = getDatasetForScope(
                'merged',
                report,
                callings,
                undefined,
                selectIndicatorLabeler(state),
            );
            const result = buildConversionResult(
                dataset,
                config.codes,
                config.method,
            );
            dispatch(reportAwardsActions.setAwards(buildAwards(result)));
        },
    });
};
