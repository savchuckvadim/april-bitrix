import type {
    KpiTaskStoreMode,
    KpiTaskStoreReloadScope,
} from '../model';

/** Подписи режимов — без кодов. */
export const KPI_TASK_STORE_MODE_LABELS: Readonly<
    Record<KpiTaskStoreMode, string>
> = {
    off: 'выключено',
    shadow: 'сверка',
    on: 'включено',
};

/** Пояснения режимов. */
export const KPI_TASK_STORE_MODE_HINTS: Readonly<
    Record<KpiTaskStoreMode, string>
> = {
    off: 'Задачи в базу не загружаются, просрочки отчёта и задачи дайджеста считаются из Битрикса.',
    shadow: 'Задачи загружаются и сверяются, на экране — числа из Битрикса.',
    on: 'Числа берутся из базы, когда она загружена и свежая; иначе — из Битрикса.',
};

export const KPI_TASK_STORE_TEXT = {
    title: 'Задачи в нашей базе',
    description:
        'Копия задач группы обзвона в базе April (номера, сроки, даты и статусы): из неё считаются «Просрочено (задачи)» отчёта и задачи дайджеста.',
    loading: 'Загрузка…',
    loadError: 'Состояние хранилища задач не загрузилось',
    noSync: 'Загрузки ещё не было.',
    timeNote: 'Время — по часам портала.',
    never: 'ещё не было',
    facts: {
        mode: 'Режим',
        interval: 'Дочитка днём',
        group: 'Группа обзвона',
        rows: 'Задач в базе',
        open: 'Открытых',
        overdueNow: 'Просрочено сейчас',
        delta: 'Последняя дочитка',
        cursor: 'Изменения дочитаны до',
        openReload: 'Ночная перечитка открытых',
        fullReload: 'Полная перечитка',
        status: 'Последний проход',
        error: 'Ошибка',
    },
    // minutes — интервал дочитки.
    intervalValue: (minutes: number) => `раз в ${minutes} мин`,
    // id — номер группы обзвона.
    groupValue: (id: number) => `№ ${id}`,
    groupNone: 'не загружалась',
    // count — открытых со сроком раньше момента ответа, at — момент ответа.
    overdueValue: (count: string, at: string) => `${count} (на ${at})`,
    statusOk: 'удачно',
    statusError: 'не удался',
    // since — когда строку писали последний раз.
    statusLoading: (since: string) => `идёт или оборвался (с ${since})`,
    errorFallback: 'Сбой прохода — подробности в журнале сервера.',
    settingsHint:
        'Режим и интервал дочитки меняются в настройках приложения портала, раздел «KPI-отчёт: задачи группы обзвона в базе April».',
    settingsLink: 'Открыть настройки',
    reloadOpen: 'Перечитать открытые',
    reloadFull: 'Перечитать все',
    queued: 'Поставлено в очередь',
    alreadyRunning: 'Перечитка уже идёт — новая не поставлена',
    actionError: 'Не удалось поставить перечитку',
} as const;

/** Подтверждение перечитки — внутри страницы, не `confirm()`. */
export const KPI_TASK_STORE_CONFIRM_TEXT: Readonly<
    Record<
        KpiTaskStoreReloadScope,
        { title: string; text: string; confirm: string }
    >
> = {
    full: {
        title: 'Перечитать все задачи группы?',
        text: 'Полная перечитка — около 900 запросов к Битриксу Воронежа и 10–15 минут. Лучше запускать вечером или ночью.',
        confirm: 'Перечитать все',
    },
    open: {
        title: 'Перечитать открытые задачи группы?',
        text: 'Перечитываются только открытые задачи группы обзвона: быстрее полной перечитки, но это тоже запросы к Битриксу портала.',
        confirm: 'Перечитать открытые',
    },
};

export const KPI_TASK_STORE_CANCEL = 'Отмена';

/** Ошибки ручек хранилища задач — по-русски, без кодов. */
export const KPI_TASK_STORE_ERROR_TEXT = {
    forbidden: 'Нет прав: хранилище задач доступно только суперпользователю.',
    unauthorized: 'Сессия админки истекла — войдите заново.',
    notFound: 'Портал с таким доменом не найден.',
    badRequest: 'Сервер не принял запрос — проверьте портал.',
    network: 'Сервер админки не отвечает — попробуйте позже.',
    // status — код ответа сервера.
    other: (status: number) => `Сервер ответил ошибкой (код ${status}).`,
    unknown: 'Не удалось выполнить запрос.',
} as const;
