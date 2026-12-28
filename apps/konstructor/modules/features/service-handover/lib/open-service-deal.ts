import { Bitrix, getCrmPath, getCrmUrl } from '@workspace/bitrix';

/**
 * Карточка сервисной сделки: слайдером поверх портала, менеджер остаётся в
 * своей сделке. Вне фрейма или при отказе слайдера — новой вкладкой.
 */
export const openServiceDeal = async (domain: string, dealId: number): Promise<void> => {
    const path = getCrmPath('deal', dealId);
    try {
        if (path && (await Bitrix.getService().api.openSlider(path))) return;
    } catch (error) {
        console.debug('service-handover: слайдер не открылся', error);
    }
    const url = getCrmUrl(domain, 'deal', dealId);
    if (url) window.open(url, '_blank', 'noreferrer');
};
