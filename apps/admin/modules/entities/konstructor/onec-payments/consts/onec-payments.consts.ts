/** Операций на странице: столько же бэк отдаёт по умолчанию (потолок — 100). */
export const ONEC_PAYMENTS_PAGE_SIZE = 30;

/** Значение «любое состояние» у фильтра: в запрос не уходит. */
export const ONEC_PAYMENTS_ANY = 'all';

/** Собственные тексты раздела «Оплаты из 1С». */
export const ONEC_PAYMENTS_TEXT = {
    title: 'Оплаты из 1С',
    subtitle:
        'Что прислала 1С и на какие версии счетов легли деньги, свежие первыми. ' +
        'Спорную оплату привяжите к счёту вручную; привязку можно снять.',

    loading: 'Загрузка…',
    loadError: 'Не удалось загрузить оплаты',
    empty: 'Оплат по этому фильтру нет.',

    filterState: 'Состояние',
    filterFrom: 'Приняты с',
    anyState: 'Любое состояние',
    resetFilter: 'Сбросить фильтры',

    colReceived: 'Принята',
    colStatus: '1С',
    colPayment: 'Платёжка',
    colInn: 'ИНН плательщика',
    colSum: 'Сумма',
    colPurpose: 'Назначение',
    colState: 'Состояние',
    colAllocations: 'Доли',
    orgInn: (inn: string) => `наша организация: ${inn}`,
    paymentNumber: (number: string) => `№ ${number}`,
    allocationOf: (allocated: string, sum: string) => `${allocated} из ${sum}`,

    resolve: 'Привязать',
    release: 'Отвязать',

    candidatesTitle: 'Счета, к которым можно привязать оплату',
    refsTitle: '1С ссылается на счета:',
    noCandidates:
        'Подходящих версий счетов нет: номеров из платежа в журнале нет, ' +
        'открытых счетов клиента с этим ИНН тоже нет.',
    cancelledHint: 'Это отмена поступления: привязывать её к счёту нечего.',
    colInvoice: 'Счёт',
    colDeal: 'Сделка',
    colComposition: 'Состав',
    colInvoiceSum: 'Сумма счёта',
    colInvoiceStatus: 'Статус',
    colRemainder: 'Остаток',

    resolveTitle: 'Привязать оплату к счетам',
    resolveHint:
        'Отметьте один или несколько счетов и сумму на каждый. По умолчанию ' +
        'подставляется остаток счёта в пределах нераспределённой суммы платежа.',
    shareLabel: (invoice: string) => `Сумма на счёт ${invoice}`,
    remainderOf: (remainder: string, sum: string) => `остаток ${remainder} из ${sum}`,
    cancelledInvoice: 'счёт отменён, привязать нельзя',
    distributed: (total: string, sum: string) => `Распределено ${total} из ${sum}`,
    undistributed: (left: string) => `Не распределено: ${left}`,
    overDistributed: (over: string) => `Больше суммы платежа на ${over}`,
    pickInvoice: 'Отметьте хотя бы один счёт',
    fixSums: 'У каждого отмеченного счёта нужна сумма больше нуля',
    cancel: 'Отмена',
    submit: 'Привязать',
    submitting: 'Привязываем…',

    resolved: 'Оплата привязана',
    resolveError: 'Не удалось привязать оплату',

    releaseTitle: 'Отвязать оплату?',
    releaseConfirm: 'Отвязать',
    released: 'Оплата отвязана, операция снова спорная',
    releaseError: 'Не удалось отвязать оплату',
} as const;
