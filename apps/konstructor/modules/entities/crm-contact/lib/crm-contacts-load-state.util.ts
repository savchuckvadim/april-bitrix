import type { CrmContactStatus } from '../model/types';

/**
 * Что известно о контактах для экрана: идёт загрузка, загрузка упала или
 * контакты готовы. Карточка контактов отчёта и строка чек-листа «Итога»
 * читают одно и то же значение, поэтому не расходятся.
 */
export type CrmContactsLoadState = 'loading' | 'failed' | 'ready';

/**
 * Пока слепок портала не пришёл, загрузка ещё не началась и считается идущей:
 * без слепка не известны ключи признаков. Идущая загрузка важнее отказа
 * прошлой попытки.
 */
export const crmContactsLoadState = (
    portalReady: boolean,
    status: CrmContactStatus,
): CrmContactsLoadState => {
    if (!portalReady || status === 'idle' || status === 'loading') return 'loading';
    return status === 'error' ? 'failed' : 'ready';
};
