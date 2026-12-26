import {
    VendorSettingGroupDtoGroup,
    type AprilConnectHealthProbeDto,
    type AprilConnectHealthReportDto,
    type AprilConnectReadyCheckDto,
    type AprilConnectReadyProbeDto,
    type UpdateVendorSettingDto,
    type VendorSettingDto,
    type VendorSettingDtoKey,
    type VendorSettingDtoSource,
    type VendorSettingGroupDto,
    type VendorSettingsResponseDto,
    type VendorTelegramBotDto,
    type VendorTelegramBotDtoKey,
    type VendorTelegramBotDtoStatus,
    type VendorTelegramBotTestResultDto,
} from '@workspace/nest-admin-api';

/**
 * Типы раздела «Настройки April» — сгенерированные DTO бэка admin
 * (`VendorSettingsController`), реестр настроек и тексты живут на бэке
 * (`@lib/vendor-settings`), фронт только показывает.
 */
export type VendorSetting = VendorSettingDto;
/** Ключ настройки — он же имя переменной окружения; перечень задаёт бэк. */
export type VendorSettingKey = VendorSettingDtoKey;
export type VendorSettingGroup = VendorSettingGroupDto;
export type VendorSettings = VendorSettingsResponseDto;
export type VendorSettingUpdate = UpdateVendorSettingDto;

/** Что действует для настройки: админка, окружение, значение по умолчанию или ничего. */
export type VendorSettingSource = VendorSettingDtoSource;
export type VendorSourceTone = 'ok' | 'muted' | 'warn';

/** Подписи «что действует» — зеркало VENDOR_SETTING_SOURCES бэка. */
export const VENDOR_SOURCE_LABELS: Readonly<
    Record<VendorSettingSource, { label: string; tone: VendorSourceTone }>
> = {
    admin: { label: 'действует значение из админки', tone: 'ok' },
    env: { label: 'действует значение из окружения приложения', tone: 'muted' },
    default: { label: 'действует значение по умолчанию', tone: 'muted' },
    none: { label: 'не задано нигде', tone: 'warn' },
};

/** Подпись бейджа: у значения по умолчанию — само значение («…: 180000»). */
export function vendorSourceLabel(
    setting: Pick<VendorSetting, 'source' | 'defaultValue'>,
): string {
    const { label } = VENDOR_SOURCE_LABELS[setting.source];
    return setting.source === 'default' && setting.defaultValue
        ? `${label}: ${setting.defaultValue}`
        : label;
}

export const VENDOR_SETTINGS_TEXT = {
    title: 'Настройки April',
    intro:
        'Общие для всех порталов настройки April: прокси за рубеж, ключи AI-сервисов и Telegram-боты. Значение отсюда важнее переменной окружения с тем же именем и применяется в течение минуты, без выкладки. Секреты хранятся зашифрованными и обратно не показываются.',
    loading: 'Загружаю настройки…',
    loadError: 'Не удалось загрузить настройки April',
    howTo: 'Где взять и как заполнить',
    save: 'Сохранить',
    reset: 'Очистить и использовать окружение',
    keepSecret: 'Значение сохранено, показывается маской. Введите новое, чтобы заменить.',
    envFallback:
        'В окружении приложения значение тоже есть: если очистить здесь, будет действовать оно.',
    noEnv: 'В окружении приложения значения нет.',
    saved: 'Настройка сохранена, применится в течение минуты',
    saveError: 'Не удалось сохранить настройку',
    updatedAt: (at: string, by: string | null): string =>
        `Изменено ${new Date(at).toLocaleString('ru-RU')}${by ? `, ${by}` : ''}.`,
} as const;

/** Проверка одного Telegram-бота: какой бот стоит в токене (сам токен не приходит). */
export type VendorTelegramBot = VendorTelegramBotDto;
export type VendorTelegramBotStatus = VendorTelegramBotDtoStatus;
export type VendorTelegramBotKey = VendorTelegramBotDtoKey;
export type VendorTelegramBotTestResult = VendorTelegramBotTestResultDto;

/** Группа, над полями которой показывается «кто есть кто» среди ботов. */
export const TELEGRAM_BOTS_GROUP = VendorSettingGroupDtoGroup['telegram-bots'];

/** Виджеты настраиваются на своей странице, здесь — только ссылка на неё. */
export const WIDGETS_GROUP = VendorSettingGroupDtoGroup.widgets;

export const WIDGETS_LINK_TEXT = {
    title: 'Виджеты приложения April — на отдельной странице',
    description: 'Названия, адреса и места встройки виджетов.',
    open: 'Открыть «Виджеты приложения»',
    rest: 'Остальные настройки этой группы меняются здесь',
} as const;

/**
 * Почта сохраняется одним набором на своей странице. Тип — `string`:
 * в сгенерированных типах этой группы ещё нет.
 */
export const MAIL_GROUP: string = 'mail';

export const MAIL_LINK_TEXT = {
    title: 'Почта — на отдельной странице',
    description: 'Сервер, ящик и отправитель исходящих писем, тестовое письмо.',
    open: 'Открыть «Почту»',
} as const;

/** Поля виджетов (название, места, адрес) — они на странице виджетов. */
const WIDGET_FIELD_KEY = /^MARKETPLACE_WIDGET_(TITLE|PLACES|URL)_/;

/**
 * Настройки группы «Виджеты», которых нет на странице виджетов (например
 * адрес сайта «Отчёта»): их по-прежнему правят в «Настройках April».
 */
export function settingsOutsideWidgetsPage<T extends { key: string }>(
    items: readonly T[],
): T[] {
    return items.filter((item) => !WIDGET_FIELD_KEY.test(item.key));
}

export const TELEGRAM_BOTS_TEXT = {
    title: 'Какие боты подключены сейчас',
    loading: 'Спрашиваю Telegram…',
    loadError: 'Не удалось проверить ботов',
    placeAdmin: 'токен — в этих настройках',
    placeEnv: 'токен — только в окружении сервера (TELEGRAM_BOT_TOKEN)',
    notSet: 'токен не задан',
    unknownName: 'бот без имени',
    test: 'Отправить тест',
    testing: 'Отправляю…',
    clientTestHint:
        'Проверка клиентского бота — «Проверить» у привязанного чата в разделе портала «Кабинет».',
    webhookOk: (url: string, pending: number): string =>
        `Сообщения боту доходят: вебхук ${url}${pending ? `, в очереди ${pending}` : ''}.`,
    webhookMissing: 'Вебхук не установлен — бот не получает сообщения (приложение bot ставит его само; проверьте адрес вебхука в окружении).',
    webhookError: (error: string, at: string | null, stale: boolean): string =>
        `Последняя ошибка доставки${at ? ` (${at})` : ''}: ${error}` +
        (stale ? ' — давно, очередь пуста: сейчас сообщения доходят.' : ''),
    sameToken: (others: readonly string[]): string =>
        `Тот же токен, что у: ${others.join(', ')}. Один бот на две задачи — так нельзя: замените токен на нужный.`,
} as const;

/** Цвет бэйджа статуса бота — тоны @workspace/april-ui. */
export const TELEGRAM_BOT_STATUS_TONE: Readonly<
    Record<VendorTelegramBotStatus, 'success' | 'muted' | 'destructive'>
> = {
    ok: 'success',
    'not-set': 'muted',
    error: 'destructive',
};

/**
 * Проверка сервера ссылок на оплату (april-connect): отчёт бэка о /api/health
 * и /api/ready. Ключа в отчёте нет никогда.
 */
export type AprilConnectHealthReport = AprilConnectHealthReportDto;
export type AprilConnectHealthProbe = AprilConnectHealthProbeDto;
export type AprilConnectReadyProbe = AprilConnectReadyProbeDto;
export type AprilConnectReadyCheck = AprilConnectReadyCheckDto;

/** Группа сервера оплат: в ней кнопка «Проверить связь» и отчёт. */
export const APRIL_CONNECT_GROUP = VendorSettingGroupDtoGroup['april-connect'];

/** Подписи известных проверок /api/ready; остальные показываются как прислал сервер. */
export const APRIL_CONNECT_READY_CHECK_LABELS: Readonly<Record<string, string>> = {
    config: 'Настройки магазина',
    db: 'База данных',
    yookassa: 'ЮKassa',
};

export const APRIL_CONNECT_CHECK_TEXT = {
    run: 'Проверить связь',
    running: 'Проверяю…',
    pendingHint: 'Если сервер завис, ответ идёт до 20 с.',
    hint: 'Сервер проверяется и автоматически раз в день в 09:00 МСК, при сбое приходит сообщение в Телеграм.',
    requestError: 'Проверка не выполнена',
    timeout: 'Ответ не пришёл за 30 с. Повторите проверку позже.',
    network: 'Запрос не дошёл до сервера админки. Проверьте сеть и повторите.',
    verdictOk: 'в порядке',
    verdictFail: 'есть сбой',
    verdictNoKey: 'ключ не задан',
    server: 'Сервер',
    serverUnknown: 'адрес не прочитан',
    checkedAt: (at: string, duration: string): string => `проверено ${at}, заняло ${duration}`,
    notPolled: 'Сервер не опрашивался',
    noKeyReason: 'ключ сервера не задан, ссылки на оплату выключены',
    healthTitle: 'Связь и ключ',
    healthPath: '/api/health',
    readyTitle: 'Готовность к оплате',
    readyPath: '/api/ready',
    probeOk: 'в порядке',
    probeFail: 'сбой',
    checkOk: 'ок',
    checkFail: 'сбой',
    version: (version: string): string => `версия ${version}`,
    serverTime: (time: string): string => `время сервера ${time}`,
    httpStatus: (status: number): string => `HTTP ${status}`,
    noAnswer: 'ответа нет',
} as const;
