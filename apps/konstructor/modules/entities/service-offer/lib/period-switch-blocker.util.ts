import type { RootState } from '@/modules/app/model/store';

const SAVE_PENDING = 'Сделка ещё сохраняется: переключите период через несколько секунд';
const INVOICE_PENDING = 'Счёт ещё выставляется: переключите период, когда он будет готов';
const CONTRACT_PENDING = 'Договор ещё формируется: переключите период, когда он будет готов';
const VARIANT_PENDING = 'Вариант ещё записывается: переключите период через несколько секунд';
const VARIANTS_LOADING = 'Варианты ещё загружаются: переключите период через несколько секунд';

/**
 * Почему период сейчас не переключить; null — можно. Идущее действие закончится
 * записью в открытый период: после переключения его сборка, номер или ссылка
 * легли бы в другой.
 */
export const periodSwitchBlocker = ({ app, dealSend, contractDocument, complectVariant }: RootState): string | null => {
    // слепок ещё не записан, или следующая отправка стоит в очереди
    if (dealSend.status === 'sending' && (dealSend.phase === 'request' || dealSend.resaveQueued)) return SAVE_PENDING;
    if (app.issuingInvoices > 0) return INVOICE_PENDING;
    if (Object.values(contractDocument.units).some(unit => unit.generate.status === 'generating')) return CONTRACT_PENDING;
    // какой вариант продолжит следующий период, видно только по списку
    if (complectVariant.status === 'loading') return VARIANTS_LOADING;
    return complectVariant.isBusy ? VARIANT_PENDING : null;
};
