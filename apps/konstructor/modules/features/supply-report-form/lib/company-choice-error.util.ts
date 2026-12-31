import type { CompanyChoiceOutcome } from '@/modules/entities/client-card';

/**
 * Почему выбор не записан в компанию. Нехватку прав повторным выбором не
 * исправить: значение ставит тот, кому компанию менять можно.
 */
export const companyChoiceError = (label: string, reason: Exclude<CompanyChoiceOutcome, 'saved'>): string =>
    reason === 'denied'
        ? `«${label}» не записано: у вас нет прав менять компанию. Попросите выбрать значение в её карточке того, кто ведёт клиента, и обновите конструктор`
        : `«${label}» не записано в компанию: выберите значение ещё раз`;
