/**
 * Каталог признаков событий (`event_tags`, приложение «Звонки»): правила
 * и справочники формы в админке. Источник правды — бэк; здесь копии для
 * проверки на лету, сервер всё равно разбирает значение сам при сохранении.
 */

/**
 * Код признака: с буквы, строчная латиница и цифры, слова через одиночный
 * «_». Копия EVENT_TAG_CODE_PATTERN бэка
 * (back: libs/portal-lib/store/app-settings/lib/event-tags.const.ts) —
 * меняется только вместе с ним.
 */
export const EVENT_TAG_CODE_PATTERN = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;

/** Пределы каталога — копия EVENT_TAG_LIMITS бэка (тот же файл). */
export const EVENT_TAG_LIMITS = {
    entries: 30,
    codeLength: 40,
    titleLength: 60,
} as const;

/** Сущность, из поля которой признак предзаполняется (пока только компания). */
export const EVENT_TAG_PREFILL_ENTITY = 'company' as const;

/**
 * Типы событий отчёта, к которым привязывается признак (`types`). Коды и
 * названия — EVENT_REPORT_EVENT_TYPE_NAME бэка
 * (back: apps/event-sales/src/event-report/types/event-report.event-codes.ts).
 */
export const EVENT_TAG_EVENT_TYPES: ReadonlyArray<{ code: string; name: string }> = [
    { code: 'xo', name: 'Холодный звонок' },
    { code: 'xoRequest', name: 'Заявка' },
    { code: 'xoLead', name: 'Лид' },
    { code: 'warm', name: 'Звонок' },
    { code: 'presentation', name: 'Презентация' },
    { code: 'hot', name: 'Звонок по решению' },
    { code: 'refine', name: 'Доработка' },
    { code: 'moneyAwait', name: 'Звонок по оплате' },
    { code: 'supply', name: 'Поставка' },
    { code: 'document', name: 'Документы' },
];

/**
 * Псевдотип «продажа» (21.12.2026): запись с ним в `types` — источник
 * продажи (EVENT_TAG_SALE_TYPE бэка, тот же файл, что шаблон кода). В
 * EVENT_TAG_EVENT_TYPES его НЕТ: это не событие отчёта, а отметка
 * «Источник продажи» у признака.
 */
export const EVENT_TAG_SALE_TYPE = 'sale' as const;

/** Тексты формы признаков. */
export const EVENT_TAGS_TEXT = {
    tabForm: 'Форма',
    tabJson: 'JSON',
    tabsLabel: 'Как редактировать признаки',
    empty: 'Признаков нет — блок в форме отчёта не показывается.',
    add: 'Добавить признак',
    remove: 'Удалить признак',
    moveUp: 'Выше',
    moveDown: 'Ниже',
    titleLabel: 'Название',
    titlePlaceholder: 'Например, Юрфорум',
    codeLabel: 'Код',
    codeLockedHint:
        'Код уже сохранённого признака не меняется: по коду признак связан с записями отчёта и истории. Название менять можно.',
    codeNewHint:
        'Код подставляется из названия латиницей; можно поправить до сохранения.',
    typesLabel: 'Для каких событий',
    typesHint: 'Ничего не отмечено — для всех событий.',
    saleSourceLabel: 'Источник продажи',
    saleSourceHint:
        'Менеджер отмечает источник в отчёте о продаже — можно несколько. Признак остаётся и в отмеченных событиях.',
    saleOnlyHint: 'Только источник продажи — в событиях не показывается.',
    saleAllEventsWarning:
        'Признак сейчас «для всех событий». С отметкой «Источник продажи» он станет только источником и пропадёт из событий. Отметьте выше, в каких событиях его показывать, и поставьте «Источник продажи» ещё раз — или оставьте его только источником.',
    saleOnlyConfirm: 'Оставить только источником продажи',
    saleCancel: 'Отмена',
    prefillLabel: 'Предзаполнять из поля компании',
    prefillAdd: 'Предзаполнять из поля компании',
    prefillRemove: 'Не предзаполнять',
    prefillFieldPlaceholder: 'Выберите поле компании',
    prefillSearch: 'Поиск поля по названию',
    prefillNothing: 'Поле не найдено',
    prefillLoading: 'Читаю поля компании на портале…',
    prefillFailed: 'Не удалось прочитать поля портала.',
    prefillRetry: 'Повторить',
    truthyPlaceholder:
        'Значения «да» через запятую (пусто — любое непустое значение)',
    invalidJson:
        'Значение не разбирается как список признаков — исправьте его во вкладке «JSON».',
    limitReached: `Больше ${EVENT_TAG_LIMITS.entries} признаков не сохранится.`,
    rowsWithErrors: 'Пока в строках есть ошибки, «Сохранить» выключено.',
} as const;

/** Ошибки строки признака. */
export const EVENT_TAG_ERROR = {
    titleEmpty: 'Укажите название.',
    titleLong: `Название длиннее ${EVENT_TAG_LIMITS.titleLength} знаков.`,
    codeEmpty: 'Укажите код.',
    codePattern:
        'Код: с латинской буквы, строчные латинские буквы и цифры, слова через одиночное «_».',
    codeLong: `Код длиннее ${EVENT_TAG_LIMITS.codeLength} знаков.`,
    codeDuplicate: 'Такой код уже есть выше.',
    codeReserved: 'Этот код занят автоматическим признаком.',
} as const;

/**
 * Коды автоматических признаков: ставит сервер, в каталог их не пишут
 * (AUTO_EVENT_TAG_CODE бэка, тот же файл, что шаблон кода).
 */
export const AUTO_EVENT_TAG_CODES: readonly string[] = ['taken_to_work', 'sent_to_decision'];
