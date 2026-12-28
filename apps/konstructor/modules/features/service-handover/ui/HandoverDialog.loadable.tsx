'use client';

import dynamic from 'next/dynamic';

/** Окно нужно после отчёта и только при включённой настройке: код грузится тогда же. */
export const HandoverDialogLoadable = dynamic(() => import('./HandoverDialog').then(m => m.HandoverDialog), {
    ssr: false,
});
