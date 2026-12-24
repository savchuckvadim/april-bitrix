import type { Tone } from '@workspace/april-ui/tones';
import {
    DATA_IMPORT_ENTITY,
    DATA_IMPORT_FIELD_STATUS,
    type DataImportEntity,
    type DataImportFieldStatus,
} from '../model';

/** Раздел настроек полей Битрикса, в котором правят поле сущности. */
export const BITRIX_FIELD_SECTION: Record<
    DataImportEntity,
    'CRM_COMPANY' | 'CRM_CONTACT'
> = {
    [DATA_IMPORT_ENTITY.company]: 'CRM_COMPANY',
    [DATA_IMPORT_ENTITY.contact]: 'CRM_CONTACT',
};

/** Статус колонки — подпись и цвет бейджа. */
export const DATA_IMPORT_STATUS_VIEW: Record<
    DataImportFieldStatus,
    { label: string; tone: Tone; hint: string }
> = {
    [DATA_IMPORT_FIELD_STATUS.our_installed]: {
        label: 'Стоит наше поле',
        tone: 'success',
        hint: 'Загрузка пишет колонку в наше поле.',
    },
    [DATA_IMPORT_FIELD_STATUS.mapped]: {
        label: 'Сопоставлено',
        tone: 'info',
        hint: 'Загрузка пишет колонку в существующее поле портала.',
    },
    [DATA_IMPORT_FIELD_STATUS.missing]: {
        label: 'Нет поля',
        tone: 'warning',
        hint: 'Колонка пропускается при загрузке: сопоставьте её или установите наше поле.',
    },
    [DATA_IMPORT_FIELD_STATUS.mapped_broken]: {
        label: 'Сопоставление сломано',
        tone: 'destructive',
        hint: 'Сопоставленного поля нет на портале или его тип не подходит — колонка пропускается.',
    },
};

/** Ключи настроек kpi-sales с лимитами загрузки — в порядке показа. */
export const DATA_IMPORT_LIMIT_CODES = [
    'data_import_batch_size',
    'data_import_batch_pause_ms',
    'data_import_max_parallel',
    'data_import_max_rows',
] as const;

export const DATA_IMPORT_TEXT = {
    title: 'Импорт данных',
    description:
        'Куда «Загрузка данных» kpi-sales пишет каждую колонку файла клиентов: в существующее поле компании или контакта портала или в наше поле. Колонка без поля при загрузке пропускается.',
    sectionCompany: 'Компания',
    sectionContact: 'Контакт',
    contactHint:
        'Каждая строка файла — отдельный контакт: ему пишутся конкурент и сумма его строки.',
    refresh: 'Обновить',
    refreshing: 'Обновляем…',
    loading: 'Читаем поля портала…',
    loadError: 'Не удалось прочитать поля портала',
    noDomain: 'У портала не указан домен — поля прочитать нельзя.',
    portalLoading: 'Загружаем портал…',
    column: 'Колонка',
    status: 'Статус',
    field: 'Поле на портале',
    actions: 'Действия',
    noField: 'Поля нет',
    ourField: 'наше',
    notInModel: 'не записано в модель портала',
    map: 'Сопоставить…',
    unmap: 'Убрать сопоставление',
    install: 'Установить наше поле',
    installing: 'Ставим…',
    noCandidates: 'На портале нет полей подходящего типа',
    mapTitle: 'Сопоставить колонку',
    mapHint:
        'Загрузка будет писать колонку в выбранное поле. Показаны только поля подходящего типа.',
    mapPlaceholder: 'Выберите поле портала',
    mapSearch: 'Название или код поля…',
    save: 'Сохранить',
    saving: 'Сохраняем…',
    cancel: 'Отмена',
    installTitle: 'Установить наше поле',
    installConfirm: 'Установить',
    openInBitrix: 'Открыть поле в Битриксе (новая вкладка)',
    warningsTitle: 'В сохранённой карте полей есть ошибки',
    limitsTitle: 'Лимиты загрузки этого портала',
    limitsDescription:
        'Те же настройки kpi-sales, что в «Настройках приложений»: сохраняются сразу для портала.',
    limitsLoading: 'Загружаем настройки…',
    limitsMissing: 'Настроек лимитов загрузки нет в ответе сервера.',
    openAppSettings: 'Все настройки приложений',
    mapped: 'Сопоставление сохранено',
    unmapped: 'Сопоставление убрано — загрузка пишет в наше поле, если оно стоит',
    installed: 'Поле установлено на портал',
    alreadyInstalled: 'Поле уже стояло — ничего не менялось',
    saveError: 'Не удалось сохранить сопоставление',
    installError: 'Не удалось установить поле',
} as const;
