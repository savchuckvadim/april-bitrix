/**
 * Ключи справочников в выгрузке бухгалтера — в порядке файла и
 * `ONEC_CATALOG` бэка (`back/apps/konstructor/src/modules/onec-catalog/type/onec-catalog.type.ts`).
 * Порядок задаёт сортировку сводки; ключ вне списка бэк загружает как есть.
 */
export const ONEC_CATALOG_KEYS: readonly string[] = [
    'Комплекты',
    'Гарант_абс',
    'носитель',
    'размещение',
    'доставка',
    'периодичность',
    'доп_усл',
    'Менеджер',
    'БлокиБол',
    'Блоки_мал',
    'Блоки_друг',
    'Блоки_проф',
    'ВидыУслугГар',
    'Организации',
    'ВидДоговора',
];

/** Элементов на странице таблицы. */
export const ONEC_CATALOG_PAGE_SIZE = 100;

/** Подписи наших сущностей в отчёте о переехавших соответствиях. */
export const ONEC_ENTITY_LABELS: Readonly<Record<string, string>> = {
    complect: 'Комплект',
    supply: 'Поставка',
    infoblock: 'Инфоблок',
    provider: 'Поставщик',
    manager: 'Менеджер',
    contract_kind: 'Вид договора',
};
