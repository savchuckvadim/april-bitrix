import type { FeatureStatusFilter } from '../model';

/** Тексты экрана «Возможности» портала. */
export const FEATURES_TEXT = {
    title: 'Возможности',
    description:
        'Что умеет приложение April на этом портале, что для каждой возможности нужно и что из этого уже стоит.',
    manualNote:
        'Страница смотрит только на отметки в админке. Виджеты и поля, поставленные на портал вручную, здесь не видны: возможность может работать у клиента и при этом значиться «не включена».',
    invalidId:
        'Некорректный номер портала в адресе страницы. Откройте портал из списка порталов.',
    loading: 'Загружаем возможности…',
    failed: 'Возможности не загрузились',
    retry: 'Повторить',
    search: 'Название возможности',
    filterLabel: 'Статус',
    empty: 'Список возможностей пока пуст. Обновите страницу позже.',
    emptyPart: 'В этой части возможностей пока нет.',
    nothingFound: 'Здесь ничего не нашли. Измените запрос или выберите «Все».',
    progress: (ready: number, total: number): string =>
        `готово ${ready} из ${total}`,
    partDisabled: 'не включена порталу',
    partDisabledHint:
        'Включить эту часть можно в разделе «Настройки приложений» → «Приложение April на портале».',
    partDisabledLink: 'Открыть «Настройки приложений»',
} as const;

/** Подписи внутри карточки возможности. */
export const FEATURE_CARD_TEXT = {
    requirements: 'Что нужно',
    noRequirements: 'Список ещё не составлен.',
    draft: 'состав уточняется',
    draftHint:
        'Список «Что нужно» ещё неполный: часть полей, списков и роботов в него пока не внесена. Даже если здесь всё готово, проверьте возможность на портале.',
    recipients: (title: string, count: number): string =>
        `Рассылку «${title}» получают: ${count}`,
    recipientsLink: 'Выбрать получателей: раздел «Сотрудники»',
    install: 'Установить всё',
} as const;

/** Сводка на шаге мастера «Поля и сущности». */
export const FEATURES_SUMMARY_TEXT = {
    progress: (ready: number, total: number): string =>
        `Возможности портала: ${FEATURES_TEXT.progress(ready, total)}`,
    link: 'Что нужно каждой: раздел «Возможности»',
} as const;

/** Порядок чипов отбора. */
export const FEATURE_STATUS_FILTERS: readonly FeatureStatusFilter[] = [
    'all',
    'ready',
    'partial',
    'off',
];

export const FEATURE_FILTER_TITLE: Record<FeatureStatusFilter, string> = {
    all: 'Все',
    ready: 'Готовы',
    partial: 'Частично',
    off: 'Не включены',
};
