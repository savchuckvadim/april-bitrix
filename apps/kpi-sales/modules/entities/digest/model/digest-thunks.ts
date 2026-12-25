import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { logClient } from '@/modules/app/lib/helper/logClient';
import { noteResponseDelivery } from '@/modules/app/lib/metrics/delivery-note';
import { safeSocketId } from '@/modules/entities/airtime';
import {
    DIGEST_PARTIAL_STATUS,
    DIGEST_PRESENTATIONS_MODE,
    type DigestBXUser,
    type DigestReport,
} from './index';
import { DigestHelper } from '../lib/api/digest-helper';
import { digestPresentationsModeOf } from '../lib/digest-presentations-mode.util';
import { isDigestAwaiting } from '../lib/digest-status.util';
import { digestActions } from './digest-slice';
import { selectDigestUsers } from './digest-users.selector';

const helper = new DigestHelper();

/** Интервал поллинг-фолбэка (WS может не подняться за прокси). */
export const DIGEST_POLL_INTERVAL_MS = 7_000;

/** Формат ключа = requestKey бэка: `day|{date}|{date}|{sortedIds}`. */
export const buildDigestRequestKey = (
    date: string,
    users: readonly { ID?: string | number }[],
): string =>
    `day|${date}|${date}|${users
        .map(user => Number(user.ID))
        .filter(id => Number.isFinite(id) && id > 0)
        .sort((a, b) => a - b)
        .join('_')}`;

const toBxUser = (user: {
    ID?: string | number;
    NAME?: string;
    LAST_NAME?: string;
}): DigestBXUser => ({
    ID: String(user.ID ?? ''),
    NAME: user.NAME ?? '',
    LAST_NAME: user.LAST_NAME ?? '',
});

interface DigestFetchOptions {
    /** Пересчитать день, игнорируя кэш бэка (кнопка «Пересчитать»/повтор после ошибки). */
    forceRefresh?: boolean;
    /** Повторный POST поллинга/WS-done: без pending и дедуп-гейта. */
    poll?: boolean;
    /**
     * Тихое автообновление открытого дня (хук useDigestAutoRefresh): уходит
     * в запросе как `autoRefresh: true`. Опрос очереди (`poll`) — не оно.
     */
    autoRefresh?: boolean;
}

let pollTimer: ReturnType<typeof setTimeout> | null = null;

const schedulePoll = (
    requestKey: string,
    dispatch: AppDispatch,
    getState: AppGetState,
): void => {
    // Опоздавший ответ прежнего ключа (день сменился, пока шёл запрос) не
    // трогает опрос текущего: таймер один на модуль.
    if (getState().digest.requestKey !== requestKey) return;
    if (pollTimer) clearTimeout(pollTimer);
    pollTimer = setTimeout(() => {
        pollTimer = null;
        const current = getState().digest;
        // partial — часть показана, итог ещё впереди: опрос не гаснет.
        if (current.requestKey !== requestKey || !isDigestAwaiting(current.status)) {
            return;
        }
        void dispatch(fetchDigest({ poll: true }));
    }, DIGEST_POLL_INTERVAL_MS);
};

/**
 * Промежуточный ответ по WS: показать готовое и держать опрос до итога.
 * Экран мог прийти в partial из error (опрос погас после сбоя сети) или из
 * ready (пересчёт того же ключа) — без опроса он ждал бы только WS done.
 */
export const receiveDigestPartial =
    (requestKey: string, data: DigestReport) =>
    (dispatch: AppDispatch, getState: AppGetState) => {
        dispatch(digestActions.partialArrived({ requestKey, data }));
        if (getState().digest.status === 'partial') {
            schedulePoll(requestKey, dispatch, getState);
        }
    };

/** Немедленный повторный POST (WS done без данных) — заберёт конверт из кэша. */
export const pollDigestNow =
    () => (dispatch: AppDispatch, getState: AppGetState) => {
        if (isDigestAwaiting(getState().digest.status)) {
            void dispatch(fetchDigest({ poll: true }));
        }
    };

/**
 * Дайджест за выбранный день по текущей выборке сотрудников (как остальные
 * вкладки: department.current, без выбора — весь видимый периметр).
 * Запрос с `progressive`: конверт ready|partial|queued|error. partial —
 * показать готовое и ждать дальше; queued/partial → поллинг раз в 7 с + WS
 * kpi-report:digest:partial / :done; устаревшие ответы отсекаются по
 * requestKey. Презентации и продажи — `presentations: onDemand` (только
 * готовые), `now` — если их подвкладка открыта или открывалась для этого дня
 * (digestPresentationsModeOf).
 */
export const fetchDigest =
    (options: DigestFetchOptions = {}) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const { app, digest } = state;
        const users = selectDigestUsers(state).map(toBxUser);
        // Пустой domain — публичная страница /share: дайджеста там нет.
        if (!app.domain || !digest.date || !users.length) return;

        const requestKey = buildDigestRequestKey(digest.date, users);
        if (!options.poll && !options.forceRefresh) {
            const sameKey = digest.requestKey === requestKey;
            if (sameKey && digest.status !== 'error' && digest.status !== 'idle') {
                return;
            }
        }
        // Повторный POST (поллинг/автообновление) только для загруженного
        // ключа: день или выборка сменились — обычный запрос уже в пути.
        if (options.poll && digest.requestKey !== requestKey) return;
        if (!options.poll) {
            dispatch(digestActions.pending({ requestKey }));
        }
        // Презентации — только когда нужны (подвкладка открыта или уже
        // открывалась для этого дня); отложенные на экране — «загружаются».
        const presentations = digestPresentationsModeOf(digest);
        if (presentations === DIGEST_PRESENTATIONS_MODE.now) {
            dispatch(digestActions.presentationsRequested({ requestKey }));
        }

        try {
            const envelope = await helper.get({
                domain: app.domain,
                filters: { kind: 'day', date: digest.date, departament: users },
                socketId: safeSocketId(),
                // Поллинг не форсит: forceRefresh только на явном действии.
                forceRefresh: options.poll ? undefined : options.forceRefresh,
                ...(options.autoRefresh ? { autoRefresh: true } : {}),
                // Дайджест по частям: основа приходит раньше задач и презентаций.
                progressive: true,
                presentations,
            });

            if (envelope.status === 'queued') {
                dispatch(digestActions.queued({ requestKey }));
                schedulePoll(requestKey, dispatch, getState);
                return;
            }
            if (envelope.status === DIGEST_PARTIAL_STATUS && envelope.data) {
                noteResponseDelivery(options.poll);
                dispatch(digestActions.partialArrived({ requestKey, data: envelope.data }));
                schedulePoll(requestKey, dispatch, getState);
                return;
            }
            if (envelope.status === 'error' || !envelope.data) {
                dispatch(
                    digestActions.failed({
                        requestKey,
                        message: envelope.message ?? 'Не удалось собрать дайджест',
                    }),
                );
                return;
            }
            noteResponseDelivery(options.poll);
            dispatch(digestActions.arrived({ requestKey, data: envelope.data }));
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Ошибка запроса дайджеста';
            dispatch(digestActions.failed({ requestKey, message }));
            logClient(
                {
                    title: 'digest',
                    level: 'error',
                    context: 'fetchDigest',
                    message,
                    domain: app.domain,
                    userId: app.bitrix.user?.ID,
                },
                { requestKey },
            );
        }
    };
