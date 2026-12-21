'use client';

import { useState } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectCrmContactScope, selectCrmContacts } from '@/modules/entities/crm-contact';
import {
    pickContactEmail,
    useInvoicePayLink,
    type DealInvoice,
    type DealInvoicePayLink,
} from '@/modules/entities/deal-invoice';

interface PayLinkScreenInput {
    items: readonly DealInvoice[];
    onLinked: (invoiceId: string, link: DealInvoicePayLink) => void;
    reload: () => Promise<void>;
}

/**
 * Окно «Ссылка на оплату»: какой счёт открыт и запрос выдачи. E-mail для
 * чека подставляется из контактов сделки, уже лежащих в сторе (новых запросов
 * нет), и только если они загружены для нынешней сделки и компании. Сам
 * ввод e-mail живёт в окне (`usePayLinkDialog`), вкладка на каждую клавишу
 * не перерисовывается.
 */
export const usePayLinkScreen = ({ items, onLinked, reload }: PayLinkScreenInput) => {
    const domain = useAppSelector(state => state.app.domain);
    const dealId = useAppSelector(state => state.app.dealId);
    const contacts = useAppSelector(selectCrmContacts);
    const loadedFor = useAppSelector(state => state.crmContact.loadedFor);
    const scope = useAppSelector(selectCrmContactScope);
    const [openId, setOpenId] = useState<string | null>(null);
    const [initialEmail, setInitialEmail] = useState('');

    const pay = useInvoicePayLink({ domain, dealId: dealId ?? 0, onLinked, reload });
    const { reset } = pay;

    // счёт берётся из списка заново: после выдачи ссылки окно само переходит на неё
    const invoice = openId ? (items.find(item => item.id === openId) ?? null) : null;

    const open = (target: DealInvoice) => {
        reset(target.id);
        setInitialEmail(target.payLink?.email ?? pickContactEmail(contacts, loadedFor, scope));
        setOpenId(target.id);
    };

    return {
        invoice,
        initialEmail,
        /** Исход выдачи по открытому счёту: чужие ответы сюда не попадают. */
        state: pay.stateOf(openId),
        /** Счета, по которым идёт выдача: над ними действия недоступны. */
        submittingIds: pay.submittingIds,
        open,
        close: () => setOpenId(null),
        submit: (email: string) => {
            if (invoice) void pay.create(invoice, email);
        },
    };
};

/** Состояние окна выдачи ссылки на оплату. */
export type PayLinkScreen = ReturnType<typeof usePayLinkScreen>;
