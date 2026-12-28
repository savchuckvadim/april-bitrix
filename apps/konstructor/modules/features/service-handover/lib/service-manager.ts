import { Bitrix } from '@workspace/bitrix';
import type { ServiceManager } from '../model/types';

/** Вне фрейма Битрикса (dev) окна выбора нет. */
export const EMPLOYEE_DIALOG_UNAVAILABLE = 'unavailable';

/** Штатное окно выбора сотрудника; null — никого не выбрали. */
export const pickServiceManager = async (): Promise<ServiceManager | null | typeof EMPLOYEE_DIALOG_UNAVAILABLE> => {
    try {
        const { api } = Bitrix.getService();
        if (!api.getInitializedData().inFrame) return EMPLOYEE_DIALOG_UNAVAILABLE;
        return await api.selectUser();
    } catch (error) {
        console.warn('service-handover: окно выбора сотрудника не открылось', error);
        return EMPLOYEE_DIALOG_UNAVAILABLE;
    }
};
