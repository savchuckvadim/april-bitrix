import { API_METHOD } from "@workspace/api"

export type ALL_ENTITIES = Entity[]
enum ENTITY_QUANTITY {
    ENTITY = 'entity',
    ENTITIES = 'entities',
}
export type Entity = {
    id: number;
    /** Заголовок группы в боковом меню; без него пункт идёт сам по себе. */
    group?: string;
    item: {
        name: string;
        title: string;
        type: ENTITY_QUANTITY;
        get: {
            url: string;
            method: API_METHOD;
        };
    };

}

// Меню по умолчанию — главная и разделы без своего меню: url — полный путь
// (baseUrl пустой).
export const homeEntities: Entity[] = [
    {
        id: 60,
        item: {
            name: 'dashboard',
            title: 'Главная',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/dashboard',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 61,
        item: {
            name: 'connect',
            title: 'Подключение',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/connect',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 62,
        item: {
            name: 'client',
            title: 'Клиенты',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/client',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 63,
        item: {
            name: 'portal',
            title: 'Порталы',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/portal/list',
                method: API_METHOD.GET
            }
        },
    },
];


// Клиенты и порталы: раздел клиентов, список порталов, обзор портала и его
// разделы без своего меню. url — ПОЛНЫЙ путь (baseUrl пустой): относительные
// `/portal` и `/client` приклеивались к baseUrl и вели на пустые адреса.
export const clientsEntities: Entity[] = [
    {
        id: 2,
        item: {
            name: 'client',
            title: 'Клиенты',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/client',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 5,
        item: {
            name: 'portal',
            title: 'Порталы',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/portal/list',
                method: API_METHOD.GET
            }
        },
    },
];


const LOCAL_APP_GROUP = 'Локальное приложение';
const MARKETPLACE_GROUP = 'Маркетплейс (не используется)';

// Раздел «Подключение»: клиента подключаем через локальное приложение April,
// страницы маркетплейса живут здесь же под своими адресами `/marketplace/*`.
// url — ПОЛНЫЙ путь (baseUrl пустой).
export const connectEntities: Entity[] = [
    {
        id: 65,
        group: LOCAL_APP_GROUP,
        item: {
            name: 'connect-new',
            title: 'Новое подключение',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/connect/new',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 64,
        group: LOCAL_APP_GROUP,
        item: {
            name: 'connect',
            title: 'Подключения',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/connect',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Названия, адреса и места виджетов — одни на все порталы
        id: 66,
        group: LOCAL_APP_GROUP,
        item: {
            name: 'connect-widgets',
            title: 'Виджеты приложения',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/connect/widgets',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 33,
        group: LOCAL_APP_GROUP,
        item: {
            name: 'marketplace-secrets',
            title: 'Ключи приложений',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/marketplace/secrets',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 31,
        group: LOCAL_APP_GROUP,
        item: {
            name: 'marketplace-installs',
            title: 'Установки',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/marketplace/installs',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 34,
        group: LOCAL_APP_GROUP,
        item: {
            name: 'marketplace-events',
            title: 'Журнал событий',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/marketplace/events',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 49,
        group: LOCAL_APP_GROUP,
        item: {
            name: 'cabinet-guide',
            title: 'Инструкция',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/marketplace/cabinet-guide',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 30,
        group: MARKETPLACE_GROUP,
        item: {
            name: 'marketplace-applications',
            title: 'Заявки',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/marketplace/applications',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 35,
        group: MARKETPLACE_GROUP,
        item: {
            name: 'marketplace-invites',
            title: 'Коды подключения',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/marketplace/invites',
                method: API_METHOD.GET
            }
        },
    },
];


// Раздел «База знаний AI (RAG)»: url — полный путь (baseUrl пустой).
export const aiKnowledgeEntities: Entity[] = [
    {
        id: 40,
        item: {
            name: 'ai-knowledge',
            title: 'Документы',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-knowledge',
                method: API_METHOD.GET
            }
        },
    },
];


// Раздел «AI-аналитика ОП»: url — полный путь (baseUrl пустой).
export const aiAnalyticsEntities: Entity[] = [
    {
        id: 50,
        item: {
            name: 'ai-analytics-refresh',
            title: 'Обновить всё',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-analytics/refresh',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 41,
        item: {
            name: 'ai-analytics-audit',
            title: 'Аудит данных',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-analytics/audit',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 42,
        item: {
            name: 'ai-analytics-model',
            title: 'Модель и обратная связь',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-analytics/model',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 56,
        item: {
            name: 'ai-analytics-call-reviews',
            title: 'Отзывы о разборах',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-analytics/call-reviews',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 44,
        item: {
            name: 'ai-analytics-guide',
            title: 'Путеводитель',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-analytics/guide',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 47,
        item: {
            name: 'ai-analytics-prompt',
            title: 'Запрос к модели',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-analytics/prompt',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 48,
        item: {
            name: 'ai-analytics-methodologies',
            title: 'Методики продаж',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-analytics/methodologies',
                method: API_METHOD.GET
            }
        },
    },
];


// Раздел «Хуки и автоматика» (верхний уровень): url — полный путь
// (baseUrl пустой). Портал выбирается на странице (?portalId=).
export const hooksEntities: Entity[] = [
    {
        id: 43,
        item: {
            name: 'hooks',
            title: 'Каталог хуков',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/hooks',
                method: API_METHOD.GET
            }
        },
    },
];


// Раздел «Журналы» (верхний уровень): url — полный путь.
export const logsEntities: Entity[] = [
    {
        id: 45,
        item: {
            name: 'logs',
            title: 'Журналы приложений',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/logs',
                method: API_METHOD.GET
            }
        },
    },
];


// Раздел «Поддержка клиентов» (верхний уровень): url — полный путь.
export const supportEntities: Entity[] = [
    {
        id: 44,
        item: {
            name: 'support',
            title: 'Путеводитель и проверка линии',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/support',
                method: API_METHOD.GET
            }
        },
    },
];

// Раздел «КП на год» (верхний уровень): персональные ссылки действующим
// клиентам со своими ценами. url — полный путь.
export const renewalOfferEntities: Entity[] = [
    {
        id: 47,
        item: {
            name: 'renewal-offer',
            title: 'Предложения клиентам',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/renewal-offer',
                method: API_METHOD.GET
            }
        },
    },
];

// Раздел «Сайт» (верхний уровень): картинки и видео страниц сайта April
// хранятся на сервере, а не в git. url — полный путь.
export const siteEntities: Entity[] = [
    {
        id: 51,
        item: {
            name: 'site-media',
            title: 'Картинки и видео',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/site/media',
                method: API_METHOD.GET
            }
        },
    },
];

// Раздел «Настройки приложения» (верхний уровень): url — полный путь.
export const settingsEntities: Entity[] = [
    {
        id: 46,
        item: {
            name: 'settings',
            title: 'Настройки April',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/settings',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Порталы с Google-таблицей KPI клиента: запись, последняя дата и ошибка
        id: 57,
        item: {
            name: 'kpi-sheets',
            title: 'Google-таблицы KPI',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/settings/kpi-sheets',
                method: API_METHOD.GET
            }
        },
    },
];


export const portalPbxEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'company',
            title: 'Компания',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/company',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 1,
        item: {
            name: 'deal',
            title: 'Сделка',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/deal',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 2,
        item: {
            name: 'user',
            title: 'Пользователь',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/user',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 3,
        item: {
            name: 'task',
            title: 'Задача',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/task',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 4,
        item: {
            name: 'departament',
            title: 'Отдел',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/departament',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 5,
        item: {
            name: 'group',
            title: 'Группа звонков',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/group',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 6,
        item: {
            name: 'smart',
            title: 'Смарт-процессы',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/smart',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 7,
        item: {
            name: 'rpa',
            title: 'RPA',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/rpa',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 8,
        item: {
            name: 'lead',
            title: 'Лид',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/lead',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 9,
        item: {
            name: 'contact',
            title: 'Контакт',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/contact',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 10,
        item: {
            name: 'rq',
            title: 'Реквизиты',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/rq',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 11,
        item: {
            name: 'list',
            title: 'Списки',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/list',
                method: API_METHOD.GET
            }
        },
    },
];


export const portalKeysEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'keys',
            title: 'Ключи портала',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/keys',
                method: API_METHOD.GET
            }
        },
    },
];

export const portalAiSettingsEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'ai-settings',
            title: 'Настройки AI',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/ai-settings',
                method: API_METHOD.GET
            }
        },
    },
];


export const portalAppSettingsEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'app-settings',
            title: 'Настройки приложений',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/app-settings',
                method: API_METHOD.GET
            }
        },
    },
    // Настройки и хуки ссылаются друг на друга: у категории настроек —
    // хуки, которые её читают; у хука — его настройки. Рядом в меню.
    {
        id: 1,
        item: {
            name: 'hooks',
            title: 'Хуки и автоматика',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/hooks',
                method: API_METHOD.GET
            }
        },
    },
    // Поля загрузки клиентов kpi-sales: лимиты загрузки — те же настройки.
    {
        id: 2,
        item: {
            name: 'data-import',
            title: 'Импорт данных',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/data-import',
                method: API_METHOD.GET
            }
        },
    },
];

// Раздел «Импорт данных» карточки портала (baseUrl `/portal/{id}`): поля
// загрузки клиентов kpi-sales и лимиты загрузки рядом с настройками.
export const portalDataImportEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'data-import',
            title: 'Импорт данных',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/data-import',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 1,
        item: {
            name: 'app-settings',
            title: 'Настройки приложений',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/app-settings',
                method: API_METHOD.GET
            }
        },
    },
];

// Раздел «Хуки и автоматика» карточки портала (baseUrl `/portal/{id}`).
export const portalHooksEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'hooks',
            title: 'Хуки и автоматика',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/hooks',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 1,
        item: {
            name: 'app-settings',
            title: 'Настройки приложений',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/app-settings',
                method: API_METHOD.GET
            }
        },
    },
];

export const portalQuestionnairesEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'questionnaires',
            title: 'Анкеты',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/questionnaires',
                method: API_METHOD.GET
            }
        },
    },
];

export const portalBadgesEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'badges',
            title: 'Бейджики',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/badges',
                method: API_METHOD.GET
            }
        },
    },
];


export const portalProviderEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'provider',
            title: 'Поставщики',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/provider',
                method: API_METHOD.GET
            }
        },
    },
    // Картинки реквизитов всех поставщиков портала + перенос из легаси.
    {
        id: 1,
        item: {
            name: 'provider-images',
            title: 'Печати, подписи и логотипы',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/provider/images',
                method: API_METHOD.GET
            }
        },
    },
];


export const garantEntities: Entity[] = [

    // Массовое обновление каталога таблицами (скачать текущие данные →
    // поправить → загрузить) + первое наполнение справочников.
    {
        id: 2,
        item: {
            name: 'catalog-tables',
            title: 'Таблицы каталога',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/catalog-tables',
                method: API_METHOD.GET
            }
        },

    },

    {
        id: 3,
        item: {
            name: 'measures',
            title: 'Measures',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/measures',
                method: API_METHOD.GET
            }
        },

    },

    {
        id: 4,
        item: {
            name: 'contracts',
            title: 'Contracts',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/contracts',
                method: API_METHOD.GET
            }
        },

    },
    {
        id: 4,
        item: {
            name: 'regions',
            title: 'Regions',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/regions',
                method: API_METHOD.GET
            }
        },

    },
    {
        id: 4,
        item: {
            name: 'supplies',
            title: 'Виды поставок',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/supplies',
                method: API_METHOD.GET
            }
        },

    },
    {
        id: 4,
        item: {
            name: 'prof-prices',
            title: 'Prof Prices',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/prof-prices',
                method: API_METHOD.GET
            }
        },

    },

    {
        id: 4,
        item: {
            name: 'complect',
            title: 'Complect',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/complect',
                method: API_METHOD.GET
            }
        },

    },
    {
        id: 4,
        item: {
            name: 'packages',
            title: 'Packages',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/packages',
                method: API_METHOD.GET
            }
        },

    },

    {
        id: 4,
        item: {
            name: 'infoblocks',
            title: 'Info Blocks',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/infoblocks',
                method: API_METHOD.GET
            }
        },

    },
    {
        id: 4,
        item: {
            name: 'infogroups',
            title: 'Info Groups',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/info-groups',
                method: API_METHOD.GET
            }
        },

    },

];


export const portalGarantEntities: Entity[] = [


    {
        id: 3,
        item: {
            name: 'measures',
            title: 'Portal Measures',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/measures',
                method: API_METHOD.GET
            }
        },

    },

    {
        id: 4,
        item: {
            name: 'portal-contracts',
            title: 'Portal Contracts',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/contracts',
                method: API_METHOD.GET
            }
        },

    },

    {
        id: 4,
        item: {
            name: 'portal-regions',
            title: 'Portal Regions',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/regions',
                method: API_METHOD.GET
            }
        },

    },


];



export const portalStatisticstEntities: Entity[] = [


    {
        id: 3,
        item: {
            name: 'transcription',
            title: 'Transcription',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/transcription',
                method: API_METHOD.GET
            }
        },

    },
]


export const konstructorEntities: Entity[] = [
    {
        id: 2,
        item: {
            name: 'Шаблоны Word КП',
            title: 'Шаблоны Word КП',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/word-template',
                method: API_METHOD.GET
            }
        },

    },
    {
        id: 3,
        item: {
            name: 'Шаблоны PDF КП',
            title: 'Шаблоны PDF КП',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/pdf-template',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 4,
        item: {
            name: 'contract',
            title: 'Виды договоров',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/contract',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 5,
        item: {
            name: 'measure',
            title: 'Единицы измерения',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/measure',
                method: API_METHOD.GET
            }
        },
    },
    {
        // НЕ путать с пунктом «Виды договоров» (`/contract`) выше: тот —
        // справочник видов договора в телефонии, а это шаблоны DOCX,
        // по которым генерируется сам документ.
        id: 6,
        item: {
            name: 'contract-template',
            title: 'Шаблоны договоров',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/contract-template',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Шаблоны DOCX отчёта о поставке. Колонки `contract_type` у них нет
        // (она только у шаблонов договоров), зато есть состав полей формы:
        // `required_fields` / `optional_fields`.
        id: 7,
        item: {
            name: 'supply-report-template',
            title: 'Шаблоны отчётов о поставке',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/supply-report-template',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Шаблоны счетов. У них, в отличие от шаблонов договоров, ЕСТЬ
        // колонка `visibility` (public | portal | provider).
        id: 8,
        item: {
            name: 'invoice-template',
            title: 'Шаблоны счетов',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/invoice-template',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Отзываемые ссылки на публичный конструктор (без Битрикса и документов).
        id: 9,
        item: {
            name: 'public-link',
            title: 'Публичные ссылки',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/public-link',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Сопроводительные письма к КП.
        id: 10,
        item: {
            name: 'offer-letter',
            title: 'Письма КП',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/offer-letter',
                method: API_METHOD.GET
            }
        },
    },
]


export const portalKonstructorEntities: Entity[] = [
    {
        id: 0,
        item: {
            name: 'contract',
            title: 'Договоры',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/contract',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 1,
        item: {
            name: 'measure',
            title: 'Единицы измерения',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/measure',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 2,
        item: {
            name: 'template',
            title: 'Шаблоны',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/template',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 3,
        item: {
            name: 'field',
            title: 'Поля',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/field',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 4,
        item: {
            name: 'counter',
            title: 'Счётчики',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/counter',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 5,
        item: {
            name: 'numerator',
            title: 'Нумераторы',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/numerator',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Портальное дерево: список сужается до шаблонов этого портала
        // ПЛЮС унаследованных общих (так отвечает GET /portal/:portal_id).
        id: 6,
        item: {
            name: 'contract-template',
            title: 'Шаблоны договоров',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/contract-template',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Портальное дерево: GET /supply-report-templates/portal/:portal_id
        // отдаёт портальные шаблоны ВМЕСТЕ с унаследованными общими.
        id: 7,
        item: {
            name: 'supply-report-template',
            title: 'Шаблоны отчётов о поставке',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/supply-report-template',
                method: API_METHOD.GET
            }
        },
    },
    {
        // Портальное дерево шаблонов счетов. Тот же модуль сущности, что и в
        // глобальном дереве: разделяются только portalId и basePath.
        id: 8,
        item: {
            name: 'invoice-template',
            title: 'Шаблоны счетов',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/invoice-template',
                method: API_METHOD.GET
            }
        },
    },
    // Шаблоны Word КП портала: страница существовала, но в сайдбаре портала
    // её не было — до неё нельзя было добраться. Пункт «Шаблоны» (/template)
    // рядом — это нумераторы PBX, не КП.
    {
        id: 9,
        item: {
            name: 'word-template',
            title: 'Шаблоны Word КП',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/word-template',
                method: API_METHOD.GET
            }
        },
    },
    // Обмен с 1С бухгалтера: оплаты, журнал счетов, справочники и соответствия
    {
        id: 10,
        item: {
            name: 'onec-payments',
            title: 'Оплаты из 1С',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/onec-payments',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 11,
        item: {
            name: 'onec-invoices',
            title: 'Счета 1С',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/onec-invoices',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 12,
        item: {
            name: 'onec-catalog',
            title: 'Справочники 1С',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/onec-catalog',
                method: API_METHOD.GET
            }
        },
    },
    {
        id: 13,
        item: {
            name: 'onec-mappings',
            title: 'Соответствия 1С',
            type: ENTITY_QUANTITY.ENTITY,
            get: {
                url: '/onec-mappings',
                method: API_METHOD.GET
            }
        },
    },
]
