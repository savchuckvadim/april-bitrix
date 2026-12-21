import type { ReactNode } from 'react';

/** Строка списка «подпись — значение» (внутри `<dl>` на две колонки). */
export const KpiSheetFact = ({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) => (
    <>
        <dt className="text-muted-foreground">{label}</dt>
        <dd>{children}</dd>
    </>
);
