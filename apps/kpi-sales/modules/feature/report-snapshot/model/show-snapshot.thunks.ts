import type { AppDispatch, RootState } from '@/modules/app/model/store';
import { callingStatisticsActions } from '@/modules/entities/calling-statistics/model/callingStatisticsSlice';
import type { ReportCallingData } from '@/modules/entities/calling-statistics/type/calling-type';
import { digestActions } from '@/modules/entities/digest/model/digest-slice';
import type { DigestReport } from '@/modules/entities/digest/model';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';
// Прямые пути, не барель фичи: нужны память ключей и применение данных.
import { applyReportData } from '@/modules/feature/report-flow/model/report-flow-thunks';
import {
    isCurrentKey,
    isLoadedKey,
    markLoadedKey,
    resolveReportFlowRequestKey,
    type ReportFlowKind,
} from '@/modules/feature/report-flow/model/report-queue.util';
import {
    isSameIdentity,
    resolveSnapshotIdentity,
} from '../lib/snapshot-identity.util';
import { reportSnapshotActions } from './report-snapshot-slice';
import {
    loadSnapshot,
    markSnapshotApplied,
    rememberOpeningKey,
} from './snapshot-memory';
import type { SnapshotIdentity, StoredSnapshot } from './report-snapshot.types';

type GetState = () => RootState;

/** Ключ запроса событий и звонков по действующему фильтру. */
export const selectFlowRequestKey = (state: RootState): string | null =>
    resolveReportFlowRequestKey(
        state.report.date,
        state.department.current,
        state.department.items,
    );

/** Флаги запроса источника в сторе. */
const flowSource = (state: RootState, kind: ReportFlowKind) =>
    kind === 'report' ? state.report : state.callingStatistics;

/**
 * Можно ли ещё показать снимок ключа: пока читали хранилище, не пришёл ли
 * свежий ответ, не сменился ли фильтр, не упал ли запрос, тот ли пользователь.
 */
const canShowFlowSnapshot = (
    state: RootState,
    kind: ReportFlowKind,
    requestKey: string,
    identity: SnapshotIdentity,
): boolean => {
    const source = flowSource(state, kind);
    return (
        isCurrentKey(kind, requestKey) &&
        !isLoadedKey(kind, requestKey) &&
        source.isLoading &&
        source.failure === null &&
        isSameIdentity(identity, resolveSnapshotIdentity(state.app))
    );
};

/** Данные снимка — в стор тем же путём, что и ответ сервера. */
const applyFlowSnapshot = (
    dispatch: AppDispatch,
    kind: ReportFlowKind,
    snapshot: StoredSnapshot<unknown>,
): void => {
    markSnapshotApplied(snapshot.value);
    if (kind === 'report') {
        // Сведения о расчёте не восстанавливаются: их принесёт свежий ответ.
        dispatch(applyReportData(snapshot.value as ReportData[]));
    } else {
        dispatch(
            callingStatisticsActions.setFetched(
                snapshot.value as ReportCallingData[],
            ),
        );
    }
};

/**
 * Пошёл запрос нового ключа событий или звонков (данные прежнего очищены) —
 * если в браузере есть снимок ровно этого ключа у этого же пользователя,
 * показать его сразу. Запрос при этом идёт как шёл: свежий ответ (или
 * WS-«готово») молча заменит цифры, неудача станет видимой ошибкой.
 *
 * Ключ помечается загруженным: страховочные запросы «по необходимости» его
 * не дублируют, опрос не стирает снимок, а упавший свежий расчёт считается
 * упавшим «пересчётом» — снимок остаётся с плашкой и «Повторить».
 */
export const showFlowSnapshot =
    (kind: ReportFlowKind) =>
    async (dispatch: AppDispatch, getState: GetState): Promise<void> => {
        const state = getState();
        const identity = resolveSnapshotIdentity(state.app);
        const requestKey = selectFlowRequestKey(state);
        if (!identity || !requestKey || !isCurrentKey(kind, requestKey)) {
            return;
        }
        rememberOpeningKey(kind, requestKey);

        const snapshot = await loadSnapshot(kind, identity);
        if (!snapshot || snapshot.requestKey !== requestKey) return;
        if (!canShowFlowSnapshot(getState(), kind, requestKey, identity)) {
            return;
        }

        applyFlowSnapshot(dispatch, kind, snapshot);
        markLoadedKey(kind, requestKey);
        dispatch(
            reportSnapshotActions.shown({
                kind,
                requestKey,
                savedAt: snapshot.savedAt,
            }),
        );
    };

/**
 * Пошёл расчёт нового дня дайджеста — снимок этого дня у этого пользователя
 * показывается сразу, статус расчёта не меняется (опрос и «обновляем…» идут
 * дальше). Свежий ответ заменит данные, ошибка — останется видимой.
 */
export const showDigestSnapshot =
    (requestKey: string) =>
    async (dispatch: AppDispatch, getState: GetState): Promise<void> => {
        const identity = resolveSnapshotIdentity(getState().app);
        if (!identity) return;
        rememberOpeningKey('digest', requestKey);

        const snapshot = await loadSnapshot('digest', identity);
        if (!snapshot || snapshot.requestKey !== requestKey) return;

        const state = getState();
        const { digest } = state;
        const isCalculating =
            digest.status === 'loading' || digest.status === 'queued';
        if (
            digest.requestKey !== requestKey ||
            digest.data ||
            !isCalculating ||
            !isSameIdentity(identity, resolveSnapshotIdentity(state.app))
        ) {
            return;
        }

        markSnapshotApplied(snapshot.value);
        dispatch(
            digestActions.showSnapshot({
                requestKey,
                data: snapshot.value as DigestReport,
            }),
        );
        dispatch(
            reportSnapshotActions.shown({
                kind: 'digest',
                requestKey,
                savedAt: snapshot.savedAt,
            }),
        );
    };
