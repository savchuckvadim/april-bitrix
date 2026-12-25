import { CABINET_GUIDE_LOCAL_APP_HREF } from '@/modules/entities/cabinet-guide/consts/cabinet-guide.const';
import type { GuideLinkItem } from '@/modules/shared/ui/guide';
import type { ConnectMemo, ConnectStep } from '../model';

export const CONNECT_TEXT = {
    title: 'Подключение клиента',
    intro: 'Клиента подключаем через локальное приложение April в его Битрикс24. Маркетплейс сейчас не используется.',
    stepsHint: 'Шаги 2–9 выполняются в карточке портала — сначала выберите портал.',
    place: (tab: string): string => `Где: вкладка портала «${tab}»`,
} as const;

export const CONNECT_GUIDE_LINK: GuideLinkItem = {
    title: 'Инструкция по шагам',
    href: CABINET_GUIDE_LOCAL_APP_HREF,
};

/** Шаги 2–9 делаются в карточке портала, поэтому ссылка у них общая. */
const PICK_PORTAL_LINKS: readonly GuideLinkItem[] = [
    { title: 'Выбрать портал', href: '/portal/list' },
];

/** Названия вкладок карточки портала — как в `buildPortalTabs`. */
const PORTAL_TAB = {
    connection: 'Подключение',
    cabinet: 'Кабинет',
    keys: 'Ключи',
    entities: 'Поля и сущности',
} as const;

export const CONNECT_STEPS: readonly ConnectStep[] = [
    {
        code: 'client_portal',
        title: 'Клиент и портал',
        text: 'Заведите организацию и её портал Битрикс24, привяжите портал к организации.',
        links: [
            { title: 'Завести клиента', href: '/client/new' },
            { title: 'Завести портал', href: '/portal/list/new' },
        ],
    },
    {
        code: 'owner',
        title: 'Владелец',
        text: 'Дайте доступ владельцу кабинета: email и ФИО. Ему уйдёт письмо со ссылкой; если почта не настроена, ссылку покажет админка.',
        portalTab: PORTAL_TAB.connection,
        links: PICK_PORTAL_LINKS,
    },
    {
        code: 'webhook',
        title: 'Вебхук',
        text: 'Вставьте вебхук портала и проверьте его. Вебхук нужен всегда: до перевода на OAuth на нём работает всё, после — события CRM и открытые линии.',
        portalTab: PORTAL_TAB.keys,
        links: PICK_PORTAL_LINKS,
    },
    {
        code: 'app_keys',
        title: 'Ключи локального приложения',
        text: 'Создайте в Битрикс24 клиента локальное приложение и внесите его client_id и client_secret. Эти ключи — только этого портала: у каждого портала своё приложение.',
        portalTab: PORTAL_TAB.connection,
        links: PICK_PORTAL_LINKS,
    },
    {
        code: 'install',
        title: 'Установка',
        text: 'Нажмите «Установить» в Битрикс24, затем «Проверить подключение».',
        portalTab: PORTAL_TAB.connection,
        links: PICK_PORTAL_LINKS,
    },
    {
        code: 'employees',
        title: 'Сотрудники',
        text: 'Сопоставьте владельца и сотрудников с пользователями Битрикс24.',
        portalTab: PORTAL_TAB.cabinet,
        links: PICK_PORTAL_LINKS,
    },
    {
        code: 'widgets',
        title: 'Виджеты',
        text: 'Отметьте нужные виджеты и нажмите «Обновить виджеты».',
        portalTab: PORTAL_TAB.connection,
        links: PICK_PORTAL_LINKS,
    },
    {
        code: 'entities',
        title: 'Поля и сущности',
        text: 'Поставьте поля, смарт-процессы и списки.',
        portalTab: PORTAL_TAB.entities,
        links: PICK_PORTAL_LINKS,
    },
    {
        code: 'oauth',
        title: 'Режим OAuth',
        text: 'Проверьте готовность и переведите портал на OAuth.',
        portalTab: PORTAL_TAB.connection,
        links: PICK_PORTAL_LINKS,
    },
];

export const CONNECT_MEMOS: readonly ConnectMemo[] = [
    {
        title: 'Ключи: не путать',
        text: 'У локального приложения ключи свои у каждого портала — они вводятся в шагах подключения портала. У приложения Маркета одна пара ключей на все порталы; сейчас она не используется.',
    },
    {
        title: 'Клиент установил приложение сам',
        text: 'Если портала у нас ещё не было, он появится в «Заявках» со статусом «ожидает». Пока его не одобрят, клиент видит экран кода подключения.',
        link: { title: 'Открыть заявки', href: '/marketplace/applications' },
    },
];
