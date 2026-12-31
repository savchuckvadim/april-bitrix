/**
 * Сервисный отдел: сделка перезаключения ведёт две сборки — «текущий период»
 * (слепок самой сделки) и «следующий период» (слепок с `serviceSmartId`,
 * элемент смарта `service_offer`, привязанный к сделке). Решение владельца 8.
 */
export type ServicePeriodMode = 'deal' | 'smart';
export type ServiceOfferStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Где лежат поля документов периода: сама сделка или элемент смарта следующего периода. */
export type PeriodPlace =
    | { kind: 'deal'; dealId: number }
    | { kind: 'smart'; dealId: number; smartId: number; entityTypeId: number };

/**
 * Где остаётся введённое в документе: сделки ещё нет, поля сделки, элемент
 * следующего периода или он ещё не создан (значения ждут его в приложении).
 */
export type PeriodStore = 'no-deal' | 'deal' | 'next-period' | 'next-period-unsaved';

/** Тип смарта «предложение на будущий период» в портальной схеме */
export const SERVICE_OFFER_SMART_TYPE = 'service_offer';

export const SERVICE_PERIOD_TITLE: Record<ServicePeriodMode, string> = {
    deal: 'Текущий период',
    smart: 'Следующий период',
};
