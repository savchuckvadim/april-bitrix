import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { selectCatalog } from '../../catalog';
import { selectModeVariantParticipants, selectOfferVariantParticipants } from '../../complect-variant';
import type { VariantsPayloadInput } from './build-variants-payload';

/** Собирает вход из частей состояния: участники приходят снаружи, остальное у входов общее. */
const toVariantsInput = (
    catalog: VariantsPayloadInput['catalog'],
    participants: VariantsPayloadInput['participants'],
    items: VariantsPayloadInput['items'],
    openVariantSmartId: number | null,
    general: VariantsPayloadInput['live']['general'],
    alternative: VariantsPayloadInput['live']['alternative'],
    serviceDepartment: boolean,
    providerWithTax: boolean | null,
): VariantsPayloadInput => ({
    catalog,
    participants,
    items,
    openVariantSmartId,
    live: { general, alternative },
    serviceDepartment,
    providerWithTax,
});

/** Сервисный отдел из контекста набора: от него зависит, какие пакеты LT собраны. */
const selectServiceDepartment = (state: RootState): boolean => Boolean(state.rowSet.context.serviceDepartment);

/**
 * Налог, с которым посчитаны живые строки (context.withTax): к нему
 * выравниваются неоткрытые варианты. Налог неизвестен (запись без признака,
 * поставщик ещё не определился): null, цены записей не выравниваются.
 */
export const selectProviderWithTax = (state: RootState): boolean | null => {
    const { withTax, taxUnknown } = state.rowSet.context;
    return taxUnknown ? null : withTax;
};

/**
 * Вход сборки участников КП (Word, PDF, оба превью) из состояния приложения.
 * КП делают по одному варианту: участник открытый незакрытый вариант при любом
 * режиме сделки, смена режима вход не пересчитывает. Пересчёт идёт при смене
 * каталога, участника, названий, открытого варианта или строк набора.
 */
export const selectOfferVariantsInput = createSelector(
    [
        (state: RootState) => selectCatalog(state),
        (state: RootState) => selectOfferVariantParticipants(state),
        (state: RootState) => state.complectVariant.items,
        (state: RootState) => state.complectVariant.openVariantSmartId,
        (state: RootState) => state.rowSet.general,
        (state: RootState) => state.rowSet.alternative,
        selectServiceDepartment,
        selectProviderWithTax,
    ],
    toVariantsInput,
);

/**
 * Вход сборки участников документов, которые идут по режиму сделки
 * (composition.mode): договор, отчёт о поставке, заявка поставки и товары
 * сделки. Режим «только открытый вариант» даёт один участник, режимы «все
 * варианты» дают все незакрытые. Пересчёт идёт при смене каталога, участников,
 * названий, открытого варианта или строк набора.
 */
export const selectModeVariantsInput = createSelector(
    [
        (state: RootState) => selectCatalog(state),
        (state: RootState) => selectModeVariantParticipants(state),
        (state: RootState) => state.complectVariant.items,
        (state: RootState) => state.complectVariant.openVariantSmartId,
        (state: RootState) => state.rowSet.general,
        (state: RootState) => state.rowSet.alternative,
        selectServiceDepartment,
        selectProviderWithTax,
    ],
    toVariantsInput,
);
