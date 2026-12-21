import type { FinanceSaleSourceFields } from '../model/sale-source.types';

/**
 * Источник продажи в «Финансах → Продажи» (21.12.2026): колонка, фильтр
 * «любой из выбранных» плюс «Не указан». Правило фильтра — зеркало
 * `matchesSaleSourceFilter` бэка (libs/shared deal-finance/sale-source-field).
 */

/** Пункт фильтра «Не указан» — продажи без источника (код бэка). */
export const SALE_SOURCE_FILTER_NONE = '__none__' as const;

/** Подписи источника продажи — одними словами в таблице, фильтре и Excel. */
export const SALE_SOURCE_TEXT = {
    column: 'Источник продажи',
    none: 'Не указан',
    all: 'Все источники',
    /**
     * Фильтры («Тип договора», «Тип клиента», источник) режут таблицу,
     * график и разделы, но не сводку вверху, «Деньги» на диаграмме и
     * строку «Итого» в Excel — подпись говорит это прямо.
     */
    caption:
        'Продажа с несколькими источниками учитывается в каждом; итоги вверху — по всем продажам',
    captionHint:
        'Продажа с несколькими источниками учитывается в каждом из них. ' +
        'Фильтры меняют таблицу сотрудников, график и разделы; итоги ' +
        'вверху, «Деньги» на диаграмме и строка «Итого» в Excel считаются ' +
        'по всем продажам — как и с фильтрами «Тип договора» и «Тип клиента».',
} as const;

/** Пара код → название источника сделки. */
export interface DealSaleSource {
    code: string;
    name: string;
}

/**
 * Источники сделки парами: длины кодов и названий бэк держит равными;
 * названия нет — код (так бэк и отдаёт коды вне каталога).
 */
export const dealSaleSources = (
    deal: FinanceSaleSourceFields,
): DealSaleSource[] => {
    const names = deal.saleSourceNames ?? [];
    return (deal.saleSourceCodes ?? []).map((code, index) => ({
        code,
        name: names[index] || code,
    }));
};

/** Подпись ячейки: названия через «, »; нет — «Не указан». */
export const saleSourceCaption = (deal: FinanceSaleSourceFields): string => {
    const names = dealSaleSources(deal).map(source => source.name);
    return names.length ? names.join(', ') : SALE_SOURCE_TEXT.none;
};

/**
 * Ничего не выбрано — все продажи; иначе подходит, если среди источников
 * есть любой выбранный, а «Не указан» берёт продажи без источника.
 * Продажа с несколькими источниками входит в каждый из них.
 */
export const matchesSaleSourceFilter = (
    dealCodes: readonly string[],
    selected: readonly string[],
): boolean => {
    if (!selected.length) return true;
    if (!dealCodes.length) return selected.includes(SALE_SOURCE_FILTER_NONE);
    return dealCodes.some(code => selected.includes(code));
};

/**
 * Показывать ли фильтр источника: есть что выбрать — или выбор уже
 * сделан. Иначе выбор, оставшийся от прошлого периода, резал бы отчёт без
 * видимого контрола, и сбросить его было бы нечем.
 */
export const shouldShowSaleSourceFilter = (
    options: readonly SaleSourceFilterOption[],
    selected: readonly string[],
): boolean => options.length > 0 || selected.length > 0;

/** Сделка проходит фильтр источника. */
export const dealMatchesSaleSourceFilter = (
    deal: FinanceSaleSourceFields,
    selected: readonly string[],
): boolean => matchesSaleSourceFilter(deal.saleSourceCodes ?? [], selected);

/** Пункт фильтра источника. */
export interface SaleSourceFilterOption {
    code: string;
    name: string;
}

/**
 * Пункты фильтра — из встретившихся в отчёте источников (по названию),
 * последним — «Не указан», если есть продажи без источника. Ни у одной
 * продажи источника нет — фильтровать нечем, пунктов нет.
 */
export const collectSaleSourceOptions = (
    deals: readonly FinanceSaleSourceFields[],
): SaleSourceFilterOption[] => {
    const sources = new Map<string, string>();
    let hasNone = false;
    for (const deal of deals) {
        const pairs = dealSaleSources(deal);
        if (!pairs.length) hasNone = true;
        for (const pair of pairs) {
            if (!sources.has(pair.code)) sources.set(pair.code, pair.name);
        }
    }
    if (!sources.size) return [];
    const options = [...sources.entries()]
        .map(([code, name]) => ({ code, name }))
        .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    return hasNone
        ? [...options, { code: SALE_SOURCE_FILTER_NONE, name: SALE_SOURCE_TEXT.none }]
        : options;
};
