/** Сделок на странице: столько же бэк отдаёт по умолчанию (потолок — 100). */
export const ONEC_INVOICES_PAGE_SIZE = 20;

/** Значение «любой» у селектов фильтра: в запрос не уходит. */
export const ONEC_INVOICES_ANY = 'all';

/** Собственные тексты раздела «Счета 1С». */
export const ONEC_INVOICES_TEXT = {
    title: 'Счета 1С',
    subtitle:
        'Журнал выданных счетов портала по сделкам. Под одним номером может ' +
        'лежать несколько версий с разным составом; заменённую версию тоже ' +
        'могут оплатить, клиент платит по тому PDF, что получил.',

    loading: 'Загрузка…',
    loadError: 'Не удалось загрузить журнал счетов',
    empty: 'Счетов по этому фильтру нет.',

    filterStatus: 'Статус',
    filterNumber: 'Номер счёта',
    filterNumberPlaceholder: 'Целиком, Enter',
    filterInn: 'ИНН клиента',
    filterInnPlaceholder: 'Enter',
    filterDeal: 'Сделка',
    filterDealPlaceholder: 'ID сделки, Enter',
    filterClientType: 'Тип клиента',
    filterFrom: 'Выданы с',
    filterTo: 'Выданы по',
    anyStatus: 'Любой статус',
    anyClientType: 'Любой тип',
    resetFilter: 'Сбросить фильтры',

    deal: (dealId: number) => `Сделка ${dealId}`,
    noClient: 'Клиент не указан',
    dealCounts: 'Счетов / оплачено',
    dealSum: 'Сумма',
    dealPaidSum: 'Оплачено',
    dealLastIssued: 'Последний счёт',

    colNumber: 'Номер',
    colVersion: 'Версия',
    colIssued: 'Выдан',
    colSet: 'Набор',
    colComplect: 'Комплект',
    colSupply: 'Поставка',
    colSum: 'Сумма',
    colStatus: 'Статус',
    colPaidSum: 'Оплачено',
    colPaidAt: 'Дата оплаты',
    colClientInn: 'ИНН клиента',
    colProvider: 'Поставщик',
    colFile: 'Файл',
    superseded: 'заменена',
    supersededHint: 'У номера есть версия новее',
    openFile: 'Открыть',
    variant: (id: number) => `вариант ${id}`,
} as const;
