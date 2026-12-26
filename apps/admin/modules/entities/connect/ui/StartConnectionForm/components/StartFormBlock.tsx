import type { ReactNode } from 'react';

interface StartFormBlockProps {
    title: string;
    children: ReactNode;
}

/** Блок формы: организация, портал или владелец; между блоками — черта. */
export const StartFormBlock = ({ title, children }: StartFormBlockProps) => (
    <section className="flex flex-col gap-3 border-t pt-4 first:border-t-0 first:pt-0">
        <h3 className="text-sm font-medium">{title}</h3>
        {children}
    </section>
);
