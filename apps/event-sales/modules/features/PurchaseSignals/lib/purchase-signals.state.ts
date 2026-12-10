import type { RootState } from '@/modules/app/model/store';
import {
    CONCURENT_DATE_FIELDS,
    readConcurentCodes,
    readConcurentOptions,
    resolveDates,
    type ConcurentOption,
    type ResolvedDate,
    type SignalCarrier,
} from './purchase-signals';

/**
 * Носители полей клиента из стейта: сделка + владелец (компания, а без неё
 * лид). Правило — у хука `usePurchaseSignals`; здесь оно одно на хук и на
 * thunk'и, которым нужен тот же ответ без React.
 */
export const signalCarriersOf = (
    bitrix: RootState['app']['bitrix'],
    portal: RootState['portal']['portal'],
): SignalCarrier[] => {
    const carriers: SignalCarrier[] = [];
    if (bitrix.deal) {
        carriers.push({
            row: bitrix.deal as unknown as Record<string, unknown>,
            fields: portal?.bitrixDeal?.bitrixfields ?? null,
        });
    }
    if (bitrix.company) {
        carriers.push({
            row: bitrix.company as unknown as Record<string, unknown>,
            fields: portal?.company?.bitrixfields ?? null,
        });
    }
    if (!bitrix.company && bitrix.lead) {
        carriers.push({
            row: bitrix.lead as unknown as Record<string, unknown>,
            fields: portal?.lead?.bitrixfields ?? null,
        });
    }
    return carriers;
};

/** Справочник конкурентов и выбранные коды. */
export interface ConcurentsChoice {
    options: ConcurentOption[];
    selected: string[];
}

/**
 * Справочник — у первого носителя, где поле установлено; выбранные — у
 * первого, где они есть (сделка точнее компании). Правка менеджера
 * (`override`) сильнее строк сущностей.
 */
export const resolveConcurentsChoice = (
    carriers: readonly SignalCarrier[],
    override: readonly string[] | null,
): ConcurentsChoice => {
    const options =
        carriers
            .map(carrier => readConcurentOptions(carrier.fields))
            .find(items => items.length > 0) ?? [];
    const stored =
        carriers
            .map(carrier => readConcurentCodes(carrier.fields, carrier.row))
            .find(codes => codes.length > 0) ?? [];
    return { options, selected: [...(override ?? stored)] };
};

/** Кто держит клиента и до какого срока — значениями, без контролов. */
export interface ConcurentsSnapshot {
    /** Имена выбранных конкурентов в порядке справочника. */
    names: string[];
    /** Сроки конкурента (оплачено до, договор до), `YYYY-MM-DD` или пусто. */
    dates: ResolvedDate[];
}

/**
 * Снимок «Конкурентов» на сейчас — то же, что видит менеджер в форме: и
 * сохранённое в CRM, и только что отмеченное.
 */
export const selectConcurentsSnapshot = (
    state: RootState,
): ConcurentsSnapshot => {
    const carriers = signalCarriersOf(state.app.bitrix, state.portal.portal);
    const { options, selected } = resolveConcurentsChoice(
        carriers,
        state.purchaseSignals.concurentCodes,
    );
    return {
        names: options
            .filter(option => selected.includes(option.code))
            .map(option => option.name),
        dates: resolveDates(
            carriers,
            CONCURENT_DATE_FIELDS,
            state.purchaseSignals.valueByCode,
        ),
    };
};
