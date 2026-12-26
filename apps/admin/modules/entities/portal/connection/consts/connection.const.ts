import { CONNECT_BOARD_PATH } from '@/modules/entities/connect/consts/connect-routes.const';

/** Адрес раздела «Подключение» портала. */
export const portalConnectionHref = (portalId: number): string =>
    `/portal/${portalId}/connection`;

/** Разделы, куда ведут шаги и плашки мастера. */
export const connectionLinks = {
    board: CONNECT_BOARD_PATH,
    portal: (portalId: number): string => `/portal/${portalId}`,
    keys: (portalId: number): string => `/portal/${portalId}/keys`,
    entities: (portalId: number): string => `/portal/${portalId}/pbx`,
    settings: (portalId: number): string => `/portal/${portalId}/app-settings`,
    cabinet: (portalId: number): string => `/portal/${portalId}/cabinet`,
    application: (portalId: number): string =>
        `/marketplace/applications/${portalId}`,
} as const;

/** Тексты мастера «Подключение». */
export const CONNECTION_TEXT = {
    title: 'Подключение портала',
    invalidId: 'Некорректный номер портала в адресе страницы.',
    noClient: 'Организация не привязана',
    guideLink: 'Инструкция по шагам',
    portalLink: 'Карточка портала',
    boardLink: 'Все подключения',
    refresh: 'Обновить статус',
    refreshing: 'Обновляем…',
    loading: 'Загружаем шаги подключения…',
    notFound: 'Портал не найден',
    notFoundHint:
        'Проверьте адрес страницы или откройте портал из списка подключений.',
    failed: 'Состояние шагов не загрузилось',
    failedHint:
        'Нажмите «Обновить статус». Сами шаги ниже можно выполнять и без сводки.',
    progress: (done: number, total: number): string =>
        `готово ${done} из ${total}`,
    allDone: 'Портал подключён полностью: все шаги готовы.',
    stepsLabel: 'Шаги подключения',
    attention: (titles: readonly string[]): string =>
        `Внимание: ${titles.join(', ')}`,
    waiting: (titles: readonly string[]): string =>
        `Ждём подтверждения: ${titles.join(', ')}. Дальше можно идти`,
    summaryLabel: 'Сейчас:',
    hintPrefix: 'Что сделать:',
    unknownStep:
        'Для этого шага в админке ещё нет формы — сделайте его по подсказке выше и нажмите «Обновить статус».',
    prev: 'Назад',
    next: 'Дальше',
    finish: 'К списку подключений',
    keysLink: 'Все ключи портала',
    appKeysNote:
        'Ключи только этого портала: у каждого портала своё локальное приложение.',
    entitiesLink: 'Поля и сущности портала',
    entitiesText:
        'Поля, смарт-процессы и списки ставятся в разделе «Поля и сущности». Когда всё поставлено, вернитесь сюда.',
    entitiesMark: 'Отметить: поставлено',
    entitiesUnmark: 'Снять отметку',
    entitiesMarkHint:
        'Портал заведён в админке, поэтому установку сущностей отмечает человек.',
    entitiesMarked: 'Отметка поставлена',
    entitiesUnmarked: 'Отметка снята',
    entitiesMarkFailed: 'Отметка не сохранилась',
    widgetsText: 'Какие виджеты нужны клиенту, отмечается в настройках портала.',
    widgetsLink: 'Выбрать виджеты: раздел «Настройки приложений»',
    cardLoading: 'Загрузка…',
    cardError: 'Не удалось загрузить кабинет портала',
    cabinetNotice: 'Пошаговое подключение — раздел «Подключение»',
} as const;

/** Плашки над шагами: портал ждёт одобрения или отключён. */
export const APPROVAL_TEXT = {
    pendingTitle: 'Клиент установил приложение сам, портал ждёт одобрения',
    pendingText:
        'Пока портал не принят в работу, клиент видит экран кода подключения.',
    pendingNoClient:
        'Организация ещё не привязана: принять портал можно сразу, а привязать — на шаге «Клиент».',
    accept: 'Принять в работу',
    accepting: 'Принимаем…',
    confirm: (domain: string): string =>
        `Принять портал ${domain} в работу? Клиент получит доступ к приложению, на портале начнётся установка полей и сущностей.`,
    thisPortal: 'клиента',
    blockedTitle: 'Портал отключён',
    blockedText:
        'Приложение на портале не работает. Вернуть доступ можно в заявке портала.',
    openApplication: 'Открыть заявку',
} as const;
