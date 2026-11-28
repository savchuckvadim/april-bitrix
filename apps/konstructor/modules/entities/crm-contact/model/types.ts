export type CrmContactStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Откуда собираются контакты: сделка и компания клиента. Любое из двух бывает
 * пустым: у сделки может не быть компании, а запуск без сделки возможен в dev.
 */
export interface CrmContactScope {
    dealId: number | null;
    companyId: number | null;
}
