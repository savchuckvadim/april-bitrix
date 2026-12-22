'use client';

import dynamic from 'next/dynamic';

/** Окно нужно только по нажатию: код грузится тогда же и экран реквизитов не утяжеляет. */
export const RqFromInnDialogLoadable = dynamic(
    () => import('./RqFromInnDialog').then(m => m.RqFromInnDialog),
    { ssr: false },
);
