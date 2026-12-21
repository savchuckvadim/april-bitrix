'use client';

import dynamic from 'next/dynamic';

/** Окно нужно только по клику на кнопку: код грузится тогда же, вкладку не утяжеляет. */
export const InvoicePayLinkDialogLoadable = dynamic(
    () => import('./InvoicePayLinkDialog').then(m => m.InvoicePayLinkDialog),
    { ssr: false },
);
