import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';

type LoadStatus = 'idle' | 'loading' | 'done' | 'failed';

export interface EntryInput {
    dealId: number | null;
    catalog: LoadStatus;
    /** Восстановление слепка сделки. */
    snapshot: 'idle' | 'loading' | 'restored' | 'none' | 'error';
    portal: LoadStatus;
    /** На портале установлен смарт «Варианты комплекта». */
    hasVariantSmart: boolean;
    variants: LoadStatus;
    variantsCount: number;
    /**
     * Вариант, который можно открыть без выбора: сборка сделки совпала с его
     * записью (pickEntryCandidate + isSameBuild). null — выбирать менеджеру.
     */
    autoOpenVariantSmartId: number | null;
    /**
     * Поставщики документов: от поставщика зависит налог в ценах, и он меняет
     * живую сборку после раскладки слепка. Решение о совпадении с вариантом
     * принимается, когда налог применён. Запрос поставщиков уже идёт на входе.
     */
    providers: LoadStatus;
    /**
     * Периоды отдела сервиса: какие варианты принадлежат следующему, видно только по
     * их списку (его запрос уходит вместе с вариантами). У остальных сделок — `done`.
     */
    periods: LoadStatus;
}

/** Куда вести со входа; `wait` — данных для решения ещё нет. */
export type EntryTarget =
    | 'wait'
    | 'catalog-failed'
    | ROUTE_KONSTRUCTOR.START
    | ROUTE_KONSTRUCTOR.VARIANTS
    | ROUTE_KONSTRUCTOR.DOCUMENT;

const isPending = (status: LoadStatus) =>
    status === 'idle' || status === 'loading';

/**
 * Решение на входе (docs/routing.md §1):
 * - сделки нет или слепка нет → старт (Избранное · Акции · Создать);
 * - варианты есть, и кандидат (подсказка «открывали в прошлый раз» либо
 *   вариант ровно один) совпал со слепком сделки → хаб документов, вариант
 *   открывается на входе без лишнего клика. Закрыт ли он, вход не выясняет:
 *   стадии из Битрикса его не держат (закрытый вариант снимется позже);
 * - варианты есть, но однозначного нет → выбор варианта;
 * - слепок восстановлен → хаб документов.
 *
 * Без каталога не работает ни один экран — это отдельный исход, а не старт.
 * Упавшие портал или список вариантов не блокируют вход: конструктор
 * работает и без смарта вариантов.
 */
export const resolveEntryTarget = (input: EntryInput): EntryTarget => {
    if (input.catalog === 'failed') return 'catalog-failed';
    if (isPending(input.catalog)) return 'wait';
    if (!input.dealId) return ROUTE_KONSTRUCTOR.START;

    if (input.snapshot === 'idle' || input.snapshot === 'loading') return 'wait';
    if (isPending(input.portal)) return 'wait';
    if (input.hasVariantSmart && isPending(input.variants)) return 'wait';

    if (input.variants === 'done' && input.variantsCount > 0) {
        // список периодов уходит за порталом: портал не прочитался — ждать нечего
        if (input.portal === 'done' && isPending(input.periods)) return 'wait';
        if (input.snapshot === 'restored' && isPending(input.providers)) return 'wait';
        const isAutoOpen =
            input.snapshot === 'restored' && input.autoOpenVariantSmartId !== null;
        return isAutoOpen ? ROUTE_KONSTRUCTOR.DOCUMENT : ROUTE_KONSTRUCTOR.VARIANTS;
    }
    return input.snapshot === 'restored'
        ? ROUTE_KONSTRUCTOR.DOCUMENT
        : ROUTE_KONSTRUCTOR.START;
};
