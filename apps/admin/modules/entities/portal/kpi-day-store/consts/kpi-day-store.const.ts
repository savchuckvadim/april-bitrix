import {
    KPI_DAY_STORE_MODE,
    type KpiDayStatus,
    type KpiDayStoreMode,
} from '../model';

/** Настройка портала (kpi-sales) с режимом хранилища; ключ черновика — snake_case code. */
export const KPI_DAY_STORE_MODE_SETTING = 'report_day_store_mode';

/** Режимы в порядке переключателя. */
export const KPI_DAY_STORE_MODES: readonly KpiDayStoreMode[] =
    Object.values(KPI_DAY_STORE_MODE);

/** На сколько месяцев назад от выбранного грузить историю (включая выбранный). */
export const KPI_DAY_STORE_DEPTHS = [1, 3, 6, 12] as const;

/** Подписи режимов: без кодов. */
export const KPI_DAY_STORE_MODE_LABELS: Readonly<
    Record<KpiDayStoreMode, string>
> = {
    off: 'выключено',
    shadow: 'сверка',
    on: 'включено',
};

/** Пояснения режимов. */
export const KPI_DAY_STORE_MODE_HINTS: Readonly<
    Record<KpiDayStoreMode, string>
> = {
    off: 'Хранилище не наполняется, отчёт считается из Битрикса.',
    shadow: 'Ночью хранилище наполняется и сверяется с отчётом; пользователи разницы не видят.',
    on: 'Отчёт берёт числа из хранилища, когда дни готовы; иначе — из Битрикса.',
};

/** Подписи состояния дня. */
export const KPI_DAY_STATUS_LABELS: Readonly<Record<KpiDayStatus, string>> = {
    ok: 'загружен',
    error: 'ошибка',
    missing: 'нет',
};

export const KPI_DAY_STORE_TEXT = {
    title: 'Хранилище KPI',
    description:
        'Копия записей «ОП KPI» и звонков по дням в нашей базе: режим портала, состояние дней месяца и загрузка истории.',
    modeLabel: 'Режим',
    modeAria: 'Режим хранилища KPI',
    monthLabel: 'Месяц',
    loading: 'Загрузка…',
    loadError: 'Состояние хранилища не загрузилось',
    records: 'Записи',
    calls: 'Звонки',
    callsMissing: 'Звонки сервер пока не отдаёт.',
    columns: {
        day: 'День',
        status: 'Состояние',
        rows: 'Строк',
        syncedAt: 'Загружен',
        closed: 'Закрыт',
        check: 'Сверка',
    },
    closedYes: 'да',
    closedNo: '—',
    noCheck: '—',
    // matched/nonZero/mismatched/skipped — числа сверки за день.
    checkLine: (
        matched: number,
        nonZero: number,
        mismatched: number,
        skipped: number,
    ) =>
        `совпало ${matched} (ненулевых ${nonZero}), разошлось ${mismatched}, пропущено ${skipped}`,
    // ok/error/missing/closed/rows — сводка по дням.
    summaryLine: (
        ok: number,
        error: number,
        missing: number,
        closed: number,
        rows: number,
    ) =>
        `загружено ${ok}, с ошибкой ${error}, нет ${missing}, закрыто ${closed}, строк ${rows}`,
    depthLabel: 'Глубина',
    depthAria: 'На сколько месяцев загрузить историю',
    // months — число месяцев.
    depthOption: (months: number) =>
        months === 1 ? 'только этот месяц' : `${months} мес. до него`,
    backfill: 'Загрузить историю',
    backfillHint:
        'Ставит загрузку в очередь: месяцы от свежего к старому, закрытые загруженные дни пропускаются. Запускать лучше ночью.',
    resync: 'Перечитать период',
    resyncHint:
        'Каждый день периода читается из Битрикса заново, в т. ч. закрытые: правки и удаления подхватываются.',
    forceLabel: 'Записать, даже если Битрикс отдал пусто',
    forceHint:
        'Обычно пустая или резко меньшая выгрузка — сбой, и день помечается ошибкой без удаления строк. Ставить, только если записи действительно удалены в Битриксе.',
    queued: 'Поставлено в очередь',
    alreadyRunning: 'Загрузка уже идёт — новая не поставлена',
    actionError: 'Не удалось поставить загрузку',
    modeSaveHint: 'Меняется сразу, через настройки приложения портала.',
    modeLoadFailed:
        'Настройки приложения портала не загрузились — режим не показан.',
    modeUnknown:
        'Сервер не знает настройку режима хранилища — нужен бэк с хранилищем KPI.',
} as const;

/** Подтверждение перехода хранилища в «включено». */
export const KPI_DAY_STORE_ENABLE_TEXT = {
    title: 'Включить отчёт из хранилища?',
    lead: 'Отчёт портала начнёт брать числа из хранилища, когда дни готовы; иначе — из Битрикса.',
    // month — выбранный месяц «2026-12».
    monthTitle: (month: string) => `Сверка за ${month}`,
    // days/matched/nonZero/mismatched/skipped — суммы по дням месяца.
    checkLine: (
        days: number,
        matched: number,
        nonZero: number,
        mismatched: number,
        skipped: number,
    ) =>
        `дней со сверкой ${days}: совпало ${matched} (ненулевых ${nonZero}), разошлось ${mismatched}, пропущено ${skipped}`,
    noCheck: 'За этот месяц сверки ещё не было.',
    mismatchWarning:
        'Есть расхождения отчёта из Битрикса и счёта из хранилища — сначала разберите их.',
    // source — «Записи» или «Звонки», missing/error — число дней.
    daysWarning: (source: string, missing: number, error: number) =>
        `${source}: дней без загрузки — ${missing}, с ошибкой — ${error}. Такие дни отчёт возьмёт из Битрикса.`,
    noWarnings: 'Все дни месяца загружены без ошибок.',
    confirm: 'Включить',
    cancel: 'Отмена',
} as const;

/** Ошибки ручек хранилища — по-русски, без кодов. */
export const KPI_DAY_STORE_ERROR_TEXT = {
    forbidden: 'Нет прав: хранилище KPI доступно только суперпользователю.',
    unauthorized: 'Сессия админки истекла — войдите заново.',
    notFound: 'Портал с таким доменом не найден.',
    badRequest: 'Сервер не принял период — проверьте месяц.',
    network: 'Сервер админки не отвечает — попробуйте позже.',
    // status — код ответа сервера.
    other: (status: number) => `Сервер ответил ошибкой (код ${status}).`,
    unknown: 'Не удалось выполнить запрос.',
} as const;
