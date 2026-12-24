/**
 * Ключи и поллинг queue-флоу отчёта (kpi-report/get + calling-statistic).
 *
 * requestKey = `${from}|${to}|${sortedIds}` — ровно формат эха бэка
 * (нормализованный ISO-период включительно): ответы и WS-события матчатся
 * строковым сравнением, устаревшие (после смены фильтра) отбрасываются.
 *
 * Поллинг обязателен (WS может не подняться) и БЕЗОПАСЕН: бэк дедуплицирует
 * job по ключу, повторный POST лишь читает конверт из кэша.
 *
 * Кроме текущего ключа здесь же память «для какого ключа источник уже
 * загружен» (loadedKeys): по ней запросы «по необходимости»
 * (ensureReportData) не просят то, что уже есть. Отметку ставит успешный
 * ответ — и запроса, и WS-события готовности; ошибка расчёта не ставит
 * (её отмечает failure слайса — см. needsRequest).
 */
import type { ReportLoadFailure } from '@/modules/shared/lib/report-load-failure/report-load-failure';

export type ReportFlowKind = 'report' | 'calling';

export const REPORT_FLOW_POLL_INTERVAL_MS = 7_000;

/**
 * Первые опросы запроса — чаще: короткий расчёт (хранилище, кэш) готов за
 * секунды, и без WS-«готово» (сокет не успел, вторая вкладка) цифры
 * приходили бы только через 7 с. Дальше — прежний интервал.
 */
export const REPORT_FLOW_FAST_POLL_INTERVAL_MS = 2_000;
export const REPORT_FLOW_FAST_POLLS = 5;

const currentKeys: Record<ReportFlowKind, string | null> = {
    report: null,
    calling: null,
};

/** Ключ, для которого источник успешно загружен (null — ещё нет). */
const loadedKeys: Record<ReportFlowKind, string | null> = {
    report: null,
    calling: null,
};

/**
 * Сохранённый фильтр применён: действующий фильтр установился, и запросы
 * «по необходимости» разрешены. До этого вкладка может меняться (настройки
 * интерфейса, ссылка `?tab=`), а фильтр ещё стартовый — запрос по нему ушёл
 * бы в очередь мусорным и тут же устарел.
 */
let savedFilterApplied = false;

const pollTimers: Record<ReportFlowKind, ReturnType<typeof setTimeout> | null> =
    {
        report: null,
        calling: null,
    };

/** Сколько опросов поставлено с последнего нового запроса (не опроса). */
const pollCounts: Record<ReportFlowKind, number> = {
    report: 0,
    calling: 0,
};

export const buildReportFlowRequestKey = (
    from: string,
    to: string,
    users: readonly { ID?: string | number }[],
): string =>
    `${from}|${to}|${users
        .map(user => Number(user.ID))
        .filter(id => Number.isFinite(id) && id > 0)
        .sort((a, b) => a - b)
        .join('_')}`;

/**
 * Ключ запроса по действующему фильтру: период и сотрудники (выбранные, а
 * при пустом выборе — все видимые, как в самих запросах). null — запрашивать
 * нечего: период не задан или сотрудников нет.
 */
export const resolveReportFlowRequestKey = (
    date: { from: string; to: string },
    current: readonly { ID?: string | number }[],
    visible: readonly { ID?: string | number }[],
): string | null => {
    const users = current.length ? current : visible;
    if (!date.from || !date.to || !users.length) return null;
    return buildReportFlowRequestKey(date.from, date.to, users);
};

/** Пометить ключ активным (все прежние ответы/поллы этого вида устаревают). */
export const setCurrentKey = (kind: ReportFlowKind, key: string): void => {
    currentKeys[kind] = key;
};

export const isCurrentKey = (kind: ReportFlowKind, key: string): boolean =>
    currentKeys[kind] === key;

/**
 * Бросить ключ, повтор которого устарел (isStaleRepeat): если он ещё
 * текущий, следующий запрос по нему — стрелками, «Применить», «по
 * необходимости» — уходит обычным, а не гасится проверкой на дубль
 * («этот ключ уже грузится»), которую некому было бы снять.
 */
export const abandonCurrentKey = (kind: ReportFlowKind, key: string): void => {
    if (currentKeys[kind] === key) currentKeys[kind] = null;
};

/** Источник успешно загружен для ключа (ответ запроса или WS-событие готовности). */
export const markLoadedKey = (kind: ReportFlowKind, key: string): void => {
    loadedKeys[kind] = key;
};

export const isLoadedKey = (kind: ReportFlowKind, key: string): boolean =>
    loadedKeys[kind] === key;

/**
 * Забыть отметку «загружено»: данные источника очищены под запрос нового
 * ключа. Иначе возврат на прежний ключ до ответа по новому выглядел бы
 * загруженным (ensureReportData его не запросил бы), а в сторе — пусто.
 */
export const forgetLoadedKey = (kind: ReportFlowKind): void => {
    loadedKeys[kind] = null;
};

/** Состояние запроса источника в сторе (report / callingStatistics). */
export interface ReportFlowRequestState {
    isLoading: boolean;
    /** Запрос по текущему ключу не удался (failure слайса); null — нет. */
    failure: ReportLoadFailure | null;
}

/**
 * Нужно ли запрашивать источник для ключа «по необходимости»: он ещё не
 * загружен для него, не запрашивается прямо сейчас и запрос по нему не
 * упал. Флаги стора относятся к текущему ключу источника: без совпадения
 * ключа они про другой, устаревший запрос.
 *
 * Упавший ключ сам не повторяется: страховка при маунте шапки сработала
 * бы на каждой полноэкранной заставке, и запрос уходил бы по кругу (экран
 * мигает, очередь бэка забивается). Повтор — только явным действием:
 * «Повторить», «Применить», «Пересчитать» или сменой фильтра.
 */
export const needsRequest = (
    kind: ReportFlowKind,
    key: string,
    { isLoading, failure }: ReportFlowRequestState,
): boolean =>
    !isLoadedKey(kind, key) &&
    !(isCurrentKey(kind, key) && (isLoading || failure !== null));

/** Сохранённый фильтр применён — запросы «по необходимости» разрешены. */
export const markSavedFilterApplied = (): void => {
    savedFilterApplied = true;
};

export const isSavedFilterApplied = (): boolean => savedFilterApplied;

export const clearPoll = (kind: ReportFlowKind): void => {
    const timer = pollTimers[kind];
    if (timer) clearTimeout(timer);
    pollTimers[kind] = null;
};

/**
 * Новый запрос источника (не опрос и не автоповтор): его опросы снова
 * начинаются с частых.
 */
export const restartPollPace = (kind: ReportFlowKind): void => {
    pollCounts[kind] = 0;
};

/** Интервал следующего опроса: первые REPORT_FLOW_FAST_POLLS — 2 с, дальше — 7 с. */
const nextPollDelay = (kind: ReportFlowKind): number => {
    pollCounts[kind] += 1;
    return pollCounts[kind] <= REPORT_FLOW_FAST_POLLS
        ? REPORT_FLOW_FAST_POLL_INTERVAL_MS
        : REPORT_FLOW_POLL_INTERVAL_MS;
};

/**
 * Один отложенный повторный POST; выполняется только если ключ всё ещё
 * актуален (смена фильтра отменяет поллинг устаревшего ключа). Задержка —
 * по счёту опросов (первые чаще, см. REPORT_FLOW_FAST_POLLS), если не задана
 * своя (автоповтор после сбоя, окно стрелок): своя задержка счёт не трогает.
 */
export const schedulePoll = (
    kind: ReportFlowKind,
    key: string,
    poll: () => void,
    delayMs?: number,
): void => {
    clearPoll(kind);
    pollTimers[kind] = setTimeout(() => {
        pollTimers[kind] = null;
        if (isCurrentKey(kind, key)) poll();
    }, delayMs ?? nextPollDelay(kind));
};

/** Сбросить всю память флоу (ключи, отметки, таймеры) — для тестов. */
export const resetReportFlowMemory = (): void => {
    for (const kind of ['report', 'calling'] as const) {
        currentKeys[kind] = null;
        loadedKeys[kind] = null;
        clearPoll(kind);
        restartPollPace(kind);
    }
    savedFilterApplied = false;
};
