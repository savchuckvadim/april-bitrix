import { isAnyOf, ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import type { AppDispatch, RootState, ThunkExtraArgument } from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report';
// Прямой путь до селектора, не барель сущности.
import { selectCountedReportRows } from '@/modules/entities/report/model/report.selectors';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics';
import {
    buildConversionResult,
    conversionSourcesStatus,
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
 * гард на пустой отчёт очищает награды. Командная конверсия читает
 * события, а звонки — если в цепочке есть звонковые показатели
 * (conversionSourcesStatus): пока нужный источник не готов (грузится,
 * запрос запланирован или упал), награды не считаются — по пустым звонкам
 * вышли бы чужие «чемпионы» и «зоны роста»; посчитаются, когда придут.
 * Ошибка источника тоже пересчитывает: награды, посчитанные до неё, не
 * висят рядом с плашкой «не загрузилось».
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
            // Запрос упал: награды по данным, которых нет, не висят.
            reportActions.setReportFailed,
            callingStatisticsActions.setFailed,
            conversionsActions.setWidgetConfig,
            portalViewActions.loaded,
            portalViewActions.saved,
            portalViewActions.publicLabelsApplied,
        ),
        effect: async (_action, { dispatch, getState }) => {
            const state = getState();
            // Без колонок, которые ещё считаются (предварительные цифры):
            // шаг с ними посчитался бы от нуля.
            const report = selectCountedReportRows(state);
            if (!report.length) {
                dispatch(reportAwardsActions.setAwards({}));
                return;
            }
            const config = state.conversions.widget.merged;
            const status = conversionSourcesStatus(
                'merged',
                {
                    events: selectEventsSourceStatus(state),
                    callings: selectCallingsSourceStatus(state),
                },
                config.codes,
            );
            if (status !== 'ready') {
                dispatch(reportAwardsActions.setAwards({}));
                return;
            }

            const callings = state.callingStatistics.items ?? [];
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
