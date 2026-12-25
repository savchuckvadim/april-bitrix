'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DealInvoice, DealInvoicePayLink, DealInvoicesStatus } from '../../model';
import { DealInvoiceHelper } from '../api/deal-invoice-helper';
import { dropInvoice, replaceInvoice, setInvoicePayLink } from '../invoice-list.util';
import { createInvoicesLoader, type InvoicesLoader } from '../invoices-loader';

const helper = new DealInvoiceHelper();

export interface DealInvoicesScope {
    domain: string;
    dealId: number;
}

/**
 * Счета сделки: один запрос на вход во вкладку, без стора. Повторная загрузка
 * и неудача оставляют прежний список на экране. Результат действия над
 * счётом встаёт в список на месте (`replace`, `drop`) без нового запроса.
 * Смена сделки сбрасывает список; `scope` — сделка, чьи счета в `items`.
 * Сама загрузка живёт в `createInvoicesLoader`, поздние ответы он отбрасывает.
 */
export const useDealInvoices = (scope: DealInvoicesScope | null) => {
    const [items, setItems] = useState<DealInvoice[]>([]);
    const [status, setStatus] = useState<DealInvoicesStatus>('loading');
    const [error, setError] = useState<string | null>(null);
    // сделка, чьи счета сейчас в `items`: после смены сделки прежний список ей не принадлежит
    const [loadedScope, setLoadedScope] = useState<DealInvoicesScope | null>(null);
    const loaderRef = useRef<InvoicesLoader | null>(null);

    const domain = scope?.domain ?? null;
    const dealId = scope?.dealId ?? null;

    useEffect(() => {
        // другая сделка: счета прежней не показываются и не годятся ей
        setItems([]);
        setStatus('loading');
        setError(null);
        setLoadedScope(null);
        if (!domain || dealId === null) return undefined;
        const loader = createInvoicesLoader({
            api: helper,
            scope: { domain, dealId },
            onLoaded: list => {
                setItems(list);
                setStatus('ready');
                setError(null);
                setLoadedScope({ domain, dealId });
            },
            onFailed: message => {
                setError(message);
                setStatus(current => (current === 'ready' ? current : 'error'));
            },
        });
        loaderRef.current = loader;
        void loader.load();
        return () => {
            loader.dispose();
            loaderRef.current = null;
        };
    }, [domain, dealId]);

    const reload = useCallback(async (): Promise<void> => {
        // повтор после ошибки показывает загрузку, обновление готового списка его не прячет
        setStatus(current => (current === 'error' ? 'loading' : current));
        await loaderRef.current?.load();
    }, []);

    const replace = useCallback(
        (invoice: DealInvoice) => setItems(current => replaceInvoice(current, invoice)),
        [],
    );
    const drop = useCallback((id: string) => setItems(current => dropInvoice(current, id)), []);
    // функциональное обновление по id: ответ выдачи не затирает результат действия, пришедший раньше
    const patchPayLink = useCallback(
        (id: string, payLink: DealInvoicePayLink) =>
            setItems(current => setInvoicePayLink(current, id, payLink)),
        [],
    );

    return { items, status, error, scope: loadedScope, reload, replace, drop, patchPayLink };
};
