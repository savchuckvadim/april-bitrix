import type { Tone } from '@workspace/april-ui/tones';
import type { KpiSheetDayKind } from '../model';

/** Группа настроек приложения kpi-sales с ключами `report_sheet_*`. */
export const KPI_SHEET_SETTINGS_GROUP = 'kpi_sheet';

/** Раздел настроек приложений портала, раскрытый на группе Google-таблицы. */
export const kpiSheetSettingsHref = (portalId: number): string =>
    `/portal/${portalId}/app-settings#group-${KPI_SHEET_SETTINGS_GROUP}`;

/** Карточка портала в админке. */
export const portalCardHref = (portalId: number): string =>
    `/portal/${portalId}`;

/** Сколько дней «Записать сейчас» пишет за раз (предел ручки бэка). */
export const KPI_SHEET_WRITE_MAX_DAYS = 62;

/**
 * Сколько ждать «Проверить доступ»: сервер синхронно ходит в Google с
 * повторами (до минуты на запрос и паузы между попытками) — общих 30 с
 * клиента админки мало.
 */
export const KPI_SHEET_CHECK_TIMEOUT_MS = 5 * 60_000;

/** Самый ранний месяц дней: сервер принимает дни 2020–2100 годов. */
export const KPI_SHEET_MIN_MONTH = '2020-01';

/**
 * Пока поставленная запись идёт: как часто перечитывать состояние дней,
 * сколько ждать самое большее, какой запас дать часам сервера и насколько
 * раньше нажатия могла начаться уже идущая запись (метка «запись
 * поставлена» живёт на сервере минуту).
 */
export const KPI_SHEET_WATCH = {
    pollMs: 5_000,
    maxMs: 5 * 60_000,
    clockSlackMs: 30_000,
    runningSlackMs: 60_000,
} as const;

/** Подписи дня — без кодов. */
export const KPI_SHEET_DAY_KIND_LABELS: Readonly<
    Record<KpiSheetDayKind, string>
> = {
    written: 'записан',
    error: 'ошибка',
    elsewhere: 'в другой таблице',
    missing: 'не записан',
};

/** Тон ячейки дня. */
export const KPI_SHEET_DAY_KIND_TONES: Readonly<Record<KpiSheetDayKind, Tone>> =
    {
        written: 'success',
        error: 'destructive',
        elsewhere: 'warning',
        missing: 'muted',
    };

/** Порядок дней в легенде. */
export const KPI_SHEET_DAY_KINDS: readonly KpiSheetDayKind[] = [
    'written',
    'error',
    'elsewhere',
    'missing',
];

/** Служебная учётная запись Google: блок в карточке портала и на общей странице. */
export const KPI_SHEET_ACCOUNT_TEXT = {
    title: 'Служебная учётная запись Google',
    keyPresent: 'ключ на сервере есть',
    keyMissing: 'ключа на сервере нет',
    copy: 'Скопировать',
    copied: 'Адрес скопирован',
    copyFailed: 'Не удалось скопировать — выделите адрес вручную.',
    grantHint: 'Дайте этому адресу права «Редактор» в таблице клиента.',
    linkWarning:
        'Не давайте доступ «все, у кого есть ссылка» — в таблице данные KPI.',
    noKey: 'Ключа Google на сервере нет — проверка доступа и запись не работают.',
    viaProxy: 'Запросы к Google идут через исходящий прокси.',
    direct: 'Запросы к Google идут напрямую.',
} as const;

/** Карточка «Google-таблица KPI» на странице портала. */
export const KPI_SHEET_TEXT = {
    title: 'Google-таблица KPI',
    description:
        'Строки «дата × менеджер» на нашем листе в таблице клиента: ночью — за последние дни, по кнопке — сейчас. Листы клиента не трогаются.',
    loading: 'Загрузка…',
    loadError: 'Состояние записи не загрузилось',
    staleNote: 'на экране — последний загруженный ответ',
    listLoading: 'загрузка…',
    // text — причина по-русски.
    listFailed: (text: string) => `не загрузилось: ${text}`,
    storeOff:
        'Хранилище KPI по дням у портала выключено, а запись берёт цифры из хранилища — сначала включите его (блок «Хранилище KPI»).',
    facts: {
        spreadsheet: 'Таблица',
        tab: 'Лист',
        enabled: 'Ночная запись',
        todayHourly: 'Сегодня каждый час',
        backfill: 'Глубина ночной записи',
        lastWritten: 'Последняя записанная дата',
        lastError: 'Ошибки записи за 31 день',
    },
    openSpreadsheet: 'открыть таблицу',
    noSpreadsheet: 'не задана',
    // raw — что лежит в настройке ссылки.
    badSpreadsheet: (raw: string) => `ссылка не разбирается: «${raw}»`,
    enabledOn: 'включена',
    enabledOff: 'выключена',
    yes: 'да',
    no: 'нет',
    // days — сколько прошлых дней, word — «день / дня / дней».
    backfillLine: (days: number, word: string) => `${days} ${word}, по вчера`,
    neverWritten: 'ещё не писали',
    // day — «20.12», at — «21.12 04:31».
    lastWrittenLine: (day: string, at: string) => `${day} (записан ${at})`,
    noError: 'нет',
    daysTitle: 'Дни месяца',
    monthLabel: 'Месяц',
    // Числа дней месяца по видам и строк на листе.
    summaryLine: (
        written: number,
        error: number,
        elsewhere: number,
        missing: number,
        rows: number,
    ) =>
        `записано ${written}, с ошибкой ${error}, в другой таблице ${elsewhere}, не записано ${missing}, строк на листе ${rows}`,
    // day — «20.12», at — «21.12 04:31», rows — строк дня.
    dayWritten: (day: string, at: string, rows: number) =>
        `${day} — записан ${at}, строк ${rows}`,
    // day — «20.12», error — причина по-русски.
    dayError: (day: string, error: string) => `${day} — ошибка: ${error}`,
    dayErrorUnknown: 'причина не сохранена',
    // day — «20.12», note — пометка сервера.
    dayElsewhere: (day: string, note: string) => `${day} — ${note}`,
    elsewhereFallback: 'записан в другую таблицу или лист',
    // day — «20.12».
    dayMissing: (day: string) => `${day} — не записан`,
    settings: 'Настройки',
    settingsHint:
        'Ссылка на таблицу, лист и расписание — в настройках приложения портала.',
    needSpreadsheet: 'Сначала укажите ссылку на таблицу в настройках.',
} as const;

/** «Проверить доступ» и «Записать сейчас». */
export const KPI_SHEET_ACTIONS_TEXT = {
    check: 'Проверить доступ',
    checkHint:
        'Открывает файл, находит наш лист (нет — создаёт) и делает пробную запись в служебную ячейку — права «Читатель» вместо «Редактор» видны сразу.',
    checking: 'Проверяем доступ…',
    checkTimeout:
        'Проверка идёт дольше обычного — Google или исходящий прокси не отвечает; повторите позже.',
    // title — название файла.
    fileLine: (title: string) => `Файл: «${title}»`,
    // tab — имя нашего листа.
    tabCreated: (tab: string) => `Лист «${tab}» создан проверкой`,
    tabAdopted: (tab: string) => `Лист «${tab}» принят как наш`,
    tabExisted: (tab: string) => `Лист «${tab}» на месте`,
    probeWritten: 'Пробная запись прошла — права «Редактор» есть',
    // seconds — «1,9», requests — запросов к Google.
    timingLine: (seconds: string, requests: number, viaProxy: boolean) =>
        `Заняло ${seconds} с, запросов к Google ${requests}${viaProxy ? ', через прокси' : ''}`,
    write: 'Записать сейчас',
    writeHint:
        'Ставит запись в очередь: пишутся только дни, готовые в хранилище KPI; сегодняшний — после дочитки хранилища. Работает и при выключенной ночной записи.',
    writeModeAria: 'Какие дни записать',
    // days — N, word — «день / дня / дней».
    windowOption: (days: number, word: string) => `последние ${days} ${word}`,
    datesOption: 'выбрать даты',
    fromLabel: 'С',
    toLabel: 'по',
    writeQueued: 'Запись поставлена в очередь.',
    writeAlreadyRunning:
        'У портала уже идёт или ждёт запись — новая не поставлена.',
    writeNotConfigured: 'Таблица не задана — запись не поставлена.',
    watching:
        'Запись идёт — состояние дней обновляется само. Новую запись можно поставить, когда эта закончится.',
    problems: {
        empty: 'Укажите обе даты.',
        order: 'Начало периода позже конца.',
        future: 'Конец периода — не позже сегодняшнего дня.',
        // max — предел дней за раз.
        tooWide: (max: number) =>
            `Не больше ${max} дней за раз — сузьте период.`,
    },
} as const;

/** Ошибки ручек записи в таблицу — по-русски, без кодов. */
export const KPI_SHEET_ERROR_TEXT = {
    forbidden:
        'Нет прав: Google-таблица KPI доступна только суперпользователю.',
    unauthorized: 'Сессия админки истекла — войдите заново.',
    notFound:
        'Сервер не знает записи в Google-таблицу — нужен бэк с этой возможностью.',
    badRequest: 'Сервер не принял период — проверьте даты.',
    network: 'Сервер админки не отвечает — попробуйте позже.',
    // status — код ответа сервера.
    other: (status: number) => `Сервер ответил ошибкой (код ${status}).`,
    unknown: 'Не удалось выполнить запрос.',
} as const;
