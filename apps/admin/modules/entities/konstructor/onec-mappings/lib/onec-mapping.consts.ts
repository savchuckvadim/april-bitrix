import type {
    OnecMappingBadge,
    OnecMappingCellStatus,
    OnecMappingEntityType,
    OnecMappingTab,
} from '../model';

/**
 * В какие справочники 1С смотрит сущность — копия `ONEC_MAPPING_TARGETS`
 * бэка (`back/apps/konstructor/src/modules/onec-catalog/type/onec-catalog.type.ts`).
 * Ручка соответствий отдаёт ячейки, но список справочников для выбора у
 * блока (четыре на одну ячейку) знает только бэк, поэтому он повторён здесь.
 * Справочник вне списка бэк отклонит с 400 — сообщение уйдёт в toast.
 */
export const ONEC_MAPPING_TARGETS: Readonly<Record<OnecMappingEntityType, readonly string[]>> = {
    complect: ['Комплекты'],
    supply: ['носитель', 'размещение', 'доставка', 'периодичность'],
    infoblock: ['БлокиБол', 'Блоки_мал', 'Блоки_друг', 'Блоки_проф'],
    provider: ['Организации'],
    manager: ['Менеджер'],
    contract_kind: ['ВидДоговора'],
};

/**
 * Сущности с одним соответствием на все свои справочники (`SINGLE_TARGET_ENTITIES`
 * бэка): блок лежит в одном из четырёх справочников блоков.
 */
export const SINGLE_TARGET_ENTITIES: readonly OnecMappingEntityType[] = ['infoblock'];

/** Слот единственной ячейки у сущности из `SINGLE_TARGET_ENTITIES`. */
export const SINGLE_SLOT = '*';

/** Заголовок единственной колонки такой сущности. */
export const SINGLE_COLUMN_TITLE = 'Элемент 1С';

/** Элементов справочника за один запрос (максимум ручки). */
export const ONEC_PICK_PAGE_SIZE = 500;

/** Вкладки экрана в порядке показа. */
export const ONEC_MAPPING_TABS: readonly OnecMappingTab[] = [
    {
        type: 'complect',
        label: 'Комплекты',
        description: 'Наши комплекты и справочник 1С «Комплекты». Подсказка подбирается по названию.',
        emptyText: 'Комплектов в каталоге нет.',
    },
    {
        type: 'supply',
        label: 'Поставки',
        description:
            'Вид поставки раскладывается на четыре справочника 1С: носитель, размещение, доставка, периодичность. Подсказка подбирается по названию в каждом.',
        emptyText: 'Видов поставки в каталоге нет.',
    },
    {
        type: 'infoblock',
        label: 'Инфоблоки',
        description:
            'Блок наполнения лежит в одном из четырёх справочников блоков 1С: БлокиБол, Блоки_мал, Блоки_друг, Блоки_проф. Выбор ищет сразу по всем четырём.',
        emptyText: 'Инфоблоков в каталоге нет.',
    },
    {
        type: 'provider',
        label: 'Поставщики',
        description:
            'Реквизиты поставщиков портала и справочник 1С «Организации». Подсказка подбирается по ИНН; без соответствия счёт ищет организацию по ИНН поставщика сам.',
        emptyText: 'У портала нет поставщиков с реквизитами.',
    },
    {
        type: 'manager',
        label: 'Менеджеры',
        description:
            'Сотрудники, выставлявшие счета на портале, и справочник 1С «Менеджер». Подсказка подбирается по имени.',
        emptyText: 'Менеджеры появятся после первых счетов, выставленных на портале.',
    },
    {
        type: 'contract_kind',
        label: 'Виды договора',
        description:
            'Тип поставки в паре с коммерцией или бюджетом и перечисление 1С «ВидДоговора». Подсказка есть для интернет-поставок.',
        emptyText: 'Типов поставки в каталоге нет.',
    },
];

/** Бейдж источника значения ячейки. */
export const ONEC_CELL_STATUS_BADGE: Readonly<Record<OnecMappingCellStatus, OnecMappingBadge | null>> = {
    draft: {
        key: 'draft',
        label: 'изменено',
        tone: 'warning',
        title: 'Правка в черновике, уйдёт кнопкой «Сохранить»',
    },
    manual: {
        key: 'manual',
        label: 'вручную',
        tone: 'info',
        title: 'Соответствие выбрано человеком',
    },
    auto: {
        key: 'auto',
        label: 'по подсказке',
        tone: 'muted',
        title: 'Соответствие заполнено автоподбором',
    },
    empty: null,
};

/** Бейдж выбранного элемента, которого нет в последней выгрузке. */
export const ONEC_REMOVED_BADGE: OnecMappingBadge = {
    key: 'removed',
    label: 'нет в выгрузке',
    tone: 'destructive',
    title: 'Элемента нет в последней выгрузке справочников: соответствие стоит проверить',
};
