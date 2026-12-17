import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import type { DealInvoice, DealInvoiceListRequest } from '../model';
import type { DealInvoiceHelper } from './api/deal-invoice-helper';

export interface InvoicesLoaderDeps {
    api: Pick<DealInvoiceHelper, 'list'>;
    scope: DealInvoiceListRequest;
    onLoaded: (items: DealInvoice[]) => void;
    onFailed: (message: string) => void;
}

export interface InvoicesLoader {
    /** Запросить список заново. Побеждает последний запрос, ответ устаревшего отбрасывается. */
    load: () => Promise<void>;
    /** Вкладку закрыли: поздние ответы больше ничего не пишут. */
    dispose: () => void;
}

/**
 * Загрузчик списка счетов без React: один запрос на вызов, устаревшие ответы
 * (поздний ответ после выхода с вкладки или после более свежего запроса)
 * отбрасываются.
 */
export const createInvoicesLoader = ({
    api,
    scope,
    onLoaded,
    onFailed,
}: InvoicesLoaderDeps): InvoicesLoader => {
    let latest = 0;
    return {
        load: async () => {
            const request = ++latest;
            try {
                const items = await api.list(scope);
                if (request === latest) onLoaded(items);
            } catch (failure) {
                if (request === latest) {
                    onFailed(requestErrorText(failure, 'Не удалось загрузить счета сделки'));
                }
            }
        },
        dispose: () => {
            latest += 1;
        },
    };
};
