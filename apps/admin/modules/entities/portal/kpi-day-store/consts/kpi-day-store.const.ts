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
} as const;
