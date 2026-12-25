import type { PeopleStatusFilter, PersonStatus } from '../model';

/** Тексты экрана «Сотрудники» портала. */
export const PEOPLE_TEXT = {
    title: 'Сотрудники',
    description:
        'Кто есть кто на портале: сотрудник Битрикс24, учётка в кабинете, роль, принадлежность и рассылки.',
    invalidId: 'Некорректный номер портала в адресе страницы.',
    loading: 'Загружаем сотрудников…',
    failed: 'Сотрудники не загрузились',
    retry: 'Загрузить ещё раз',
    search: 'ФИО или почта',
    filterLabel: 'Статус',
    refresh: 'Обновить из Битрикс24',
    refreshing: 'Обновляем…',
    refreshed: 'Список сотрудников обновлён',
    empty: 'На портале пока никого: нет ни сотрудников Битрикс24, ни учёток. Проверьте вебхук портала и нажмите «Обновить из Битрикс24».',
    nothingFound: 'Никого не нашли. Измените запрос или выберите «Все».',
    employeesErrorTitle: 'Битрикс24 не отдал список сотрудников',
    employeesErrorHint:
        'Пока видны только учётки кабинета и люди из рассылок. Проверьте вебхук портала и нажмите «Обновить из Битрикс24».',
    moreLists: 'Остальные списки получателей — в настройках портала',
    withoutBitrix: 'Дать доступ человеку, которого нет в Битрикс24',
    failedAction: 'Не получилось',
} as const;

/** Шапка таблицы. */
export const PEOPLE_COLUMNS = {
    employee: 'Сотрудник',
    account: 'Учётка',
    role: 'Роль',
    parts: 'Принадлежность',
    subscriptions: 'Рассылки',
    telegram: 'Telegram',
    status: 'Статус',
} as const;

/** Подписи внутри строки. */
export const PERSON_TEXT = {
    noName: 'Без имени',
    unknownEmployee: (id: string): string => `Сотрудник Битрикс24 № ${id}`,
    notLinked: 'Не связан с сотрудником Битрикс24',
    employeeMissing: 'В Битрикс24 не найден или уволен',
    noEmail: 'почта не указана',
    emailVerified: 'почта подтверждена',
    emailNotVerified: 'почта не подтверждена',
    noPassword: 'пароль не задан',
    telegramNoName: 'привязан',
    unknownList: 'список без названия',
    linkFirst: 'Сначала свяжите с сотрудником Битрикс24',
    roleLabel: (name: string): string => `Роль: ${name}`,
    ownerRoleHint:
        'Чтобы сменить роль владельца, сначала передайте права другому: выберите ему роль «владелец».',
    actionsLabel: (name: string): string => `Действия: ${name}`,
    select: (name: string): string => `Отметить: ${name}`,
} as const;

/** Порядок чипов отбора. */
export const PEOPLE_STATUS_FILTERS: readonly PeopleStatusFilter[] = [
    'all',
    'active',
    'none',
    'request',
    'revoked',
];

export const PEOPLE_FILTER_TITLE: Record<PeopleStatusFilter, string> = {
    all: 'Все',
    active: 'Заведены',
    none: 'Не заведены',
    request: 'Заявки',
    revoked: 'Доступ снят',
};

export const PERSON_STATUS_VIEW = {
    none: { label: 'не заведён', tone: 'muted' },
    request: { label: 'заявка', tone: 'warning' },
    active: { label: 'заведён', tone: 'success' },
    revoked: { label: 'доступ снят', tone: 'destructive' },
} as const satisfies Record<PersonStatus, { label: string; tone: string }>;
