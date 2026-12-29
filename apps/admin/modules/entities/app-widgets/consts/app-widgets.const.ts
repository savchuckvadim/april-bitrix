import {
    CONNECT_BOARD_PATH,
    CONNECT_WIDGETS_PATH,
} from '@/modules/entities/connect/consts/connect-routes.const';
import type { GuideLinkItem } from '@/modules/shared/ui/guide';
import type {
    AppWidgetProduct,
    WidgetField,
    WidgetValueSource,
} from '../model';

/** Ссылка на страницу с экранов портала: где меняются названия и места. */
export const APP_WIDGETS_LINK: GuideLinkItem = {
    title: 'Названия, адреса и места — в «Виджеты приложения»',
    href: CONNECT_WIDGETS_PATH,
};

/** После сохранения: к порталам, где нажать «Обновить» или «Переустановить». */
export const OPEN_PORTALS_LINK: GuideLinkItem = {
    title: 'Открыть порталы',
    href: CONNECT_BOARD_PATH,
};

/** Справочник мест в документации Битрикс24. */
export const PLACES_DOCS_LINK: GuideLinkItem = {
    title: 'Справочник мест в документации Битрикс24',
    href: 'https://apidocs.bitrix24.ru/api-reference/widgets/placements.html',
};

export const WIDGET_GROUPS: ReadonlyArray<{
    product: AppWidgetProduct;
    title: string;
}> = [
    { product: 'sales', title: 'Отдел продаж' },
    { product: 'service', title: 'Отдел сервиса' },
];

export const WIDGET_FIELD_LABEL: Record<WidgetField, string> = {
    title: 'Название',
    frontUrl: 'Адрес фронта',
    places: 'Места встройки',
};

export const WIDGET_SOURCE_LABEL: Record<WidgetValueSource, string> = {
    admin: 'из админки',
    env: 'из окружения сервера',
    default: 'по умолчанию',
};

/** Чего не хватает, чтобы сохранить; остальное проверяет сервер. */
export const WIDGET_FIELD_ERROR: Record<WidgetField, string> = {
    title: 'Введите название',
    frontUrl: 'Введите адрес',
    places: 'Выберите хотя бы одно место',
};

/** Что сделать после сохранения — по тому, что меняли; порядок показа. */
export const WIDGET_NEXT_STEPS: ReadonlyArray<{
    field: WidgetField;
    text: string;
}> = [
    {
        field: 'frontUrl',
        text: 'Битрикс24 открывает адрес, с которым виджет поставили: чтобы заработал новый, нажмите у каждого портала «Обновить виджеты».',
    },
    {
        field: 'places',
        text: 'Чтобы места появились на порталах, нажмите у портала «Обновить виджеты».',
    },
    {
        field: 'title',
        text: 'Битрикс24 сам старое название не меняет: нажмите у портала «Переустановить виджеты».',
    },
];

/** «Где взять и как заполнить» — коротко про каждое поле. */
export const WIDGET_HELP: ReadonlyArray<{ field: WidgetField; text: string }> =
    [
        {
            field: 'title',
            text: 'подпись вкладки или пункта меню, которую видит менеджер в Битрикс24. Коротко, до 100 знаков.',
        },
        {
            field: 'frontUrl',
            text: 'полный адрес страницы виджета, начиная с https://. Страница должна открываться без перехода на другой домен, иначе виджет зависнет на заставке. Сначала проверьте новую страницу на тестовом портале.',
        },
        {
            field: 'places',
            text: 'где в Битрикс24 открывается виджет. Выбирайте из списка: сверху — рекомендуемые, остальные ищутся по названию или коду. Смарт-процессов в списке нет — введите в поиске код вида CRM_DYNAMIC_183_DETAIL_TAB, где 183 — номер типа смарт-процесса.',
        },
    ];

export const APP_WIDGETS_TEXT = {
    title: 'Виджеты приложения',
    intro: 'Одинаково для всех порталов. Какие виджеты стоят на портале, выбирается в его настройках',
    loading: 'Загружаем виджеты…',
    failed: 'Виджеты не загрузились',
    retry: 'Загрузить ещё раз',
    save: 'Сохранить',
    saving: 'Сохраняем…',
    saved: (title: string): string => `Виджет «${title}» сохранён`,
    reset: 'Вернуть по умолчанию',
    resetIntro: 'Вместо значений из админки вернутся значения по умолчанию.',
    /** Поле и его значение в вопросе перед возвратом. */
    resetField: (label: string, value: string): string => `${label}: ${value}`,
    nextTitle: 'Что дальше',
    howTo: 'Где взять и как заполнить',
    updatedAt: (at: string, by: string | null): string =>
        `Изменено ${new Date(at).toLocaleString('ru-RU')}${by ? `, ${by}` : ''}`,
} as const;

export const PLACES_TEXT = {
    choose: 'Выберите места',
    chosen: (count: number): string => `Выбрано мест: ${count}`,
    search: 'Название места или код',
    empty: 'Такого места нет. Свой код вводится латиницей, например CRM_DYNAMIC_183_DETAIL_TAB',
    recommended: 'Рекомендуемые',
    custom: 'Добавлены по коду',
    add: (code: string): string => `Добавить место ${code}`,
    remove: (name: string): string => `Убрать место «${name}»`,
    needsScope: (scope: string): string => `нужно право ${scope}`,
    /** names — места через запятую, уже в кавычках. */
    scopeWarning: (names: string, scope: string): string =>
        `Пока у приложения April нет права ${scope}, Битрикс24 не поставит виджет сюда: ${names}.`,
} as const;
