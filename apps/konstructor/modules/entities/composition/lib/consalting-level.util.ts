import type { Catalog, KService } from '../../catalog';

/**
 * Консалтинг в наборе один (решение владельца 28.12.2026): «Советы экспертов»
 * или «Премиум», старший вбирает младшего. Горячая линия есть у всех и в
 * выборе не участвует. Что входит в комплект без доплаты, говорит каталог
 * (KComplect.defaults.consalting), платный выбор лежит в составе
 * (Composition.consalting). В документы идёт старшая услуга из двух, отдельной
 * строкой с ценой — только платный выбор (sync-set).
 */
export const HOTLINE_CODE = 'hotline';

/** Старшинство: «Премиум» полностью включает «Советы экспертов»; у горячей линии 0 */
const CONSALTING_LEVEL: Readonly<Record<string, number>> = { sovex: 1, pkpremium: 2 };

export const consaltingLevel = (code: string | null | undefined): number =>
    (code ? CONSALTING_LEVEL[code] : undefined) ?? 0;

const consaltingService = (catalog: Catalog, code: string): KService | null =>
    catalog.services.consalting.find(service => service.code === code) ?? null;

const seniorService = (catalog: Catalog, codes: readonly (string | null)[]): KService | null => {
    const senior = codes.reduce(
        (best, code) => (consaltingLevel(code) > consaltingLevel(best) ? code : best),
        null,
    );
    return senior ? consaltingService(catalog, senior) : null;
};

/** Консалтинг, который входит в комплекты без доплаты: старший из них; кроме горячей линии ничего нет — null */
export const includedConsalting = (catalog: Catalog, complectCodes: readonly string[]): KService | null =>
    seniorService(
        catalog,
        complectCodes.flatMap(code => catalog.complects.byCode[code]?.defaults.consalting ?? []),
    );

/** Один консалтинг набора: старшая услуга из входящей в комплекты и платной; нет ни той, ни другой — null */
export const currentConsalting = (
    catalog: Catalog,
    complectCodes: readonly string[],
    paid: string | null,
): KService | null => seniorService(catalog, [includedConsalting(catalog, complectCodes)?.code ?? null, paid]);

/** Консалтинг для печати: горячая линия и, если есть, одна услуга набора */
export const printedConsalting = (
    catalog: Catalog,
    complectCodes: readonly string[],
    paid: string | null,
): KService[] =>
    [consaltingService(catalog, HOTLINE_CODE), currentConsalting(catalog, complectCodes, paid)].filter(
        service => service !== null,
    );

export interface ConsaltingChoice {
    /** Подпись варианта без доплаты */
    baseLabel: string;
    /** Платные услуги старше входящей; выбранная раньше остаётся в списке, чтобы её было видно */
    options: KService[];
}

/** Что предложить менеджеру в выборе консалтинга */
export const consaltingChoice = (
    catalog: Catalog,
    complectCodes: readonly string[],
    paid: string | null,
): ConsaltingChoice => {
    const included = includedConsalting(catalog, complectCodes);
    return {
        baseLabel: included ? `Входит в комплект: ${included.name}` : 'Только Горячая линия',
        options: catalog.services.consalting.filter(
            service => consaltingLevel(service.code) > consaltingLevel(included?.code) || service.code === paid,
        ),
    };
};
