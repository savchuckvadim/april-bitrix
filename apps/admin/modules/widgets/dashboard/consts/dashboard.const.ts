import { GUIDE_PATH as AI_GUIDE_PATH } from '@/modules/entities/ai-analytics-guide/consts/ai-analytics-guide.const';
import {
    CABINET_GUIDE_LOCAL_APP_HREF,
    CABINET_GUIDE_PATH,
} from '@/modules/entities/cabinet-guide/consts/cabinet-guide.const';
import type { GuideLinkItem } from '@/modules/shared/ui/guide';
import type { ClientStats, DashboardConnectStep, DashboardGuide } from '../model';

/** Сколько клиентов показывать в «Последних клиентах». */
export const RECENT_CLIENTS_LIMIT = 5;

/** Сколько порталов показывать в «Что не доделано». */
export const UNFINISHED_LIMIT = 5;

export const DASHBOARD_TEXT = {
    title: 'Главная',
    subtitle: 'С чего начать и что под рукой',
    connect: {
        title: 'Подключить клиента',
        description:
            'Путь от нового клиента до работающего приложения в его Битрикс24.',
        open: 'Новое подключение',
    },
    unfinished: {
        title: 'Что не доделано',
        description: 'Порталы, у которых остались шаги подключения',
        all: 'Все подключения',
        proceed: 'Продолжить',
        noClient: 'организация не привязана',
        nextStep: (title: string): string => `Следующий шаг: ${title}`,
        failed: 'Состояние подключений не загрузилось — откройте «Все подключения».',
    },
    guides: {
        title: 'Путеводители',
    },
    clients: {
        title: 'Клиенты',
        description: 'Организации, которым принадлежат порталы',
        total: 'Всего клиентов',
        loading: 'Загрузка…',
        loadError: 'Клиенты не загрузились',
        details: ({ active, inactive }: ClientStats): string =>
            `действуют ${active}, отключены ${inactive}`,
        all: 'Все клиенты',
        add: 'Добавить',
    },
    recent: {
        title: 'Последние клиенты',
        description: 'Недавно добавленные клиенты',
        all: 'Посмотреть все',
        open: 'Открыть клиента',
        noEmail: 'Email не указан',
        active: 'действует',
        inactive: 'отключён',
    },
} as const;

export const CONNECT_GUIDE_LINK: GuideLinkItem = {
    title: 'Инструкция по шагам',
    href: CABINET_GUIDE_LOCAL_APP_HREF,
};

/** Путь подключения клиента вкратце; подробно — в разделе «Подключение». */
export const DASHBOARD_CONNECT_STEPS: readonly DashboardConnectStep[] = [
    {
        title: 'Клиент',
        text: 'Организация и её email',
        link: { title: 'Завести клиента', href: '/client/new' },
    },
    {
        title: 'Портал',
        text: 'Домен Битрикс24 клиента',
        link: { title: 'Завести портал', href: '/portal/list/new' },
    },
    {
        title: 'Приложение',
        text: 'Вебхук, ключи локального приложения, установка',
        link: { title: 'Открыть порталы', href: '/portal/list' },
        note: 'шаги — на вкладке «Подключение» портала',
    },
    {
        title: 'Виджеты и сущности',
        text: 'Что увидит клиент в Битрикс24',
        link: { title: 'Как это устроено', href: CABINET_GUIDE_LOCAL_APP_HREF },
    },
];

export const DASHBOARD_GUIDES: readonly DashboardGuide[] = [
    {
        link: {
            title: 'Подключение и кабинет клиента',
            href: CABINET_GUIDE_PATH,
        },
        text: 'как подключить портал, владелец, Telegram',
    },
    {
        link: { title: 'AI-аналитика', href: AI_GUIDE_PATH },
        text: 'разборы звонков, пороги, запуск',
    },
    {
        link: { title: 'Поддержка', href: '/support' },
        text: 'линия поддержки и её проверка',
    },
];
