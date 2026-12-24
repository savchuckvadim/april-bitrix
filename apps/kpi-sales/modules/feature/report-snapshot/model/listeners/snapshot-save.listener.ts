import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { digestActions } from '@/modules/entities/digest/model/digest-slice';
import { isCurrentKey } from '@/modules/feature/report-flow/model/report-queue.util';
import type { ReportFlowKind } from '@/modules/feature/report-flow/model/report-queue.util';
import { saveSnapshot } from '../save-snapshot';
import { selectFlowRequestKey } from '../show-snapshot.thunks';

type SnapshotListener = ListenerMiddlewareInstance<
    RootState,
    AppDispatch,
    ThunkExtraArgument
>;

/**
 * Ключ, к которому относится ответ событий или звонков. Ответ применяется
 * только для текущего ключа (запрос и WS сверяют его), но период в сторе в
 * окне стрелок уже новый — тогда ключ фильтра не совпадёт с текущим, и
 * снимок не пишется вовсе, чтобы не записать старые цифры под новым ключом.
 */
const flowAnswerKey = (state: RootState, kind: ReportFlowKind) => {
    const requestKey = selectFlowRequestKey(state);
    return requestKey && isCurrentKey(kind, requestKey) ? requestKey : null;
};

/**
 * Запись снимков по свежим ответам (запрос, опрос, WS-«готово»,
 * автообновление). Только итог: предварительные цифры отчёта по частям
 * (provisional) снимком не пишутся никогда — следующее открытие показало бы
 * их за окончательные цифры прошлого раза.
 */
export const startSnapshotSaveListeners = (listener: SnapshotListener) => {
    listener.startListening({
        actionCreator: reportActions.setFetchedReport,
        effect: (action, { getState }) => {
            if (action.payload.provisional) return;
            const state = getState();
            const requestKey = flowAnswerKey(state, 'report');
            if (!requestKey) return;
            saveSnapshot('report', state.app, requestKey, action.payload.report);
        },
    });

    listener.startListening({
        actionCreator: callingStatisticsActions.setFetched,
        effect: (action, { getState }) => {
            const state = getState();
            const requestKey = flowAnswerKey(state, 'calling');
            if (!requestKey) return;
            saveSnapshot('calling', state.app, requestKey, action.payload.items);
        },
    });

    listener.startListening({
        actionCreator: digestActions.arrived,
        effect: (action, { getState }) => {
            const state = getState();
            const { requestKey, data } = action.payload;
            // Ответ устаревшего дня редьюсер отбросил — писать нечего.
            if (state.digest.requestKey !== requestKey) return;
            saveSnapshot('digest', state.app, requestKey, data);
        },
    });
};
