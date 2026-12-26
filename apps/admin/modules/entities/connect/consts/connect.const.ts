import { CABINET_GUIDE_LOCAL_APP_HREF } from '@/modules/entities/cabinet-guide/consts/cabinet-guide.const';
import type { GuideLinkItem } from '@/modules/shared/ui/guide';
import type { ConnectMemo } from '../model';

export const CONNECT_GUIDE_LINK: GuideLinkItem = {
    title: 'Инструкция по шагам',
    href: CABINET_GUIDE_LOCAL_APP_HREF,
};

/** Тексты доски подключений. */
export const BOARD_TEXT = {
    title: 'Подключения',
    intro: 'Клиента подключаем через локальное приложение April в его Битрикс24. Маркетплейс сейчас не используется.',
    start: 'Новое подключение',
    loading: 'Загружаем подключения…',
    failed: 'Подключения не загрузились',
    retry: 'Загрузить ещё раз',
    emptyTitle: 'Подключений пока нет',
    emptyText:
        'Начните с кнопки «Новое подключение»: нужны организация клиента и адрес её портала Битрикс24.',
    installsTitle: 'Новые установки без клиента',
    installsText:
        'Клиент установил приложение сам, портал ждёт одобрения. Откройте портал, привяжите организацию и примите его в работу.',
    portalsTitle: 'Порталы',
    portalsText:
        'У каждого портала восемь обязательных шагов и один по желанию — «Сотрудники». «Продолжить» открывает первый не сделанный.',
    portalsNone: 'Порталов в работе нет.',
    columnPortal: 'Портал',
    columnClient: 'Организация',
    columnProgress: 'Готово',
    columnNext: 'Следующий шаг',
    noClient: 'не привязана',
    allDone: 'Всё готово',
    blocked: 'Отключён',
    pending: 'Ждёт одобрения',
    progress: (done: number, total: number): string =>
        `готово ${done} из ${total}`,
    portalFallback: (portalId: number): string => `Портал №${portalId}`,
    stepFallback: (number: number): string => `Шаг ${number}`,
    proceed: 'Продолжить',
    open: 'Открыть',
    clientsTitle: 'Клиенты без портала',
    clientsText:
        'Организация заведена, а портала Битрикс24 у неё ещё нет. Заведите портал — откроются шаги подключения.',
    clientNoEmail: 'email не указан',
    addPortal: 'Завести портал',
} as const;

/** Тексты начала подключения. */
export const START_TEXT = {
    title: 'Новое подключение',
    intro: 'Укажите организацию и адрес её портала Битрикс24. Дальше откроются шаги подключения, начиная с владельца кабинета.',
    clientTitle: 'Организация',
    modeLabel: 'Организация: новая или уже заведённая',
    modeNew: 'Новая',
    modeExisting: 'Уже заведена',
    name: 'Название организации',
    email: 'Email организации (если есть)',
    emailHint:
        'Если организация с таким email уже заведена, портал привяжется к ней.',
    client: 'Организация',
    clientPlaceholder: 'Выберите организацию',
    clientSearch: 'Название или email',
    clientEmpty: 'Такой организации нет — выберите «Новая»',
    clientsLoading: 'Загружаем организации…',
    clientsFailed:
        'Список организаций не загрузился. Обновите страницу или заведите новую.',
    portalTitle: 'Портал Битрикс24',
    domain: 'Адрес портала',
    domainHint:
        'Например, client.bitrix24.ru — можно вставить адрес из браузера целиком.',
    submit: 'Начать подключение',
    submitting: 'Заводим…',
    back: 'Все подключения',
} as const;

/** Что не так в форме — рядом с полем. */
export const START_ERROR = {
    client: 'Выберите организацию.',
    name: 'Введите название организации.',
    email: 'Проверьте email: в нём должна быть «@».',
    domain: 'Введите адрес портала.',
} as const;

/** Итог заведения — всплывающим сообщением. */
export const START_RESULT = {
    created: (domain: string): string => `Портал ${domain} заведён`,
    existed: (domain: string): string => `Портал ${domain} уже был заведён`,
    clientCreated: (name: string): string => `Организация «${name}» создана.`,
    clientTaken: (name: string): string =>
        `Привязан к организации «${name}».`,
} as const;

/** Памятки под доской: что легко перепутать или не заметить. */
export const CONNECT_MEMOS: readonly ConnectMemo[] = [
    {
        title: 'Ключи: не путать',
        text: 'У локального приложения ключи свои у каждого портала — они вводятся в шагах подключения портала. У приложения Маркета одна пара ключей на все порталы; сейчас она не используется.',
    },
    {
        title: 'Клиент установил приложение сам',
        text: 'Если портала у нас ещё не было, он появится вверху этой страницы и в «Заявках» со статусом «ожидает». Пока его не примут в работу, клиент видит экран кода подключения.',
        link: { title: 'Открыть заявки', href: '/marketplace/applications' },
    },
];
