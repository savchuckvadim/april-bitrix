import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { appActions } from '@/modules/app/model/AppSlice';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import { reportActions } from '@/modules/entities/report/model/report-slice';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import { digestActions } from '@/modules/entities/digest/model/digest-slice';
import { REPORT_SNAPSHOT_KINDS } from '../../consts/report-snapshot.consts';
import { resolveSnapshotIdentity } from '../../lib/snapshot-identity.util';
import { loadSnapshot } from '../snapshot-memory';
import { showDigestSnapshot, showFlowSnapshot } from '../show-snapshot.thunks';
import { dropShownSnapshots } from '../drop-snapshot.thunks';

type SnapshotListener = ListenerMiddlewareInstance<
    RootState,
    AppDispatch,
    ThunkExtraArgument
>;

/**
 * Показ снимков. Триггеры — те же действия, которыми запросы очищают данные
 * под новый ключ (очистка событий и звонков, «pending» дня дайджеста):
 * сам запрос уже ушёл или уходит, снимок только закрывает ожидание.
 *
 * Чтение хранилища начинается раньше — как только известны портал и
 * пользователь (setAppData): к приходу структуры и фильтра снимок уже в
 * памяти, и цифры появляются вместе с запросом.
 */
export const startSnapshotShowListeners = (listener: SnapshotListener) => {
    listener.startListening({
        actionCreator: appActions.setAppData,
        effect: (_action, { getState }) => {
            const identity = resolveSnapshotIdentity(getState().app);
            if (!identity) return;
            REPORT_SNAPSHOT_KINDS.forEach(kind => {
                void loadSnapshot(kind, identity);
            });
        },
    });

    // «Смотреть как…» — цифры снимка реального пользователя убираются.
    listener.startListening({
        actionCreator: appActions.setViewAsUser,
        effect: (_action, { dispatch, getOriginalState }) => {
            dispatch(dropShownSnapshots(getOriginalState().reportSnapshot));
        },
    });

    listener.startListening({
        actionCreator: reportActions.clearReportData,
        effect: async (_action, { dispatch }) => {
            await dispatch(showFlowSnapshot('report'));
        },
    });

    listener.startListening({
        actionCreator: callingStatisticsActions.clearData,
        effect: async (_action, { dispatch }) => {
            await dispatch(showFlowSnapshot('calling'));
        },
    });

    listener.startListening({
        actionCreator: digestActions.pending,
        effect: async (action, { dispatch }) => {
            await dispatch(showDigestSnapshot(action.payload.requestKey));
        },
    });
};
