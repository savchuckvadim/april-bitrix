'use client';

import type { ContractConfirmSectionView, ContractConfirmTone } from '../lib/contract-confirm-view.util';

export interface ContractConfirmSectionProps {
    section: ContractConfirmSectionView;
}

const TONE_CLASS: Record<ContractConfirmTone, string> = {
    main: 'text-sm font-medium text-foreground',
    note: 'text-xs text-muted-foreground',
    warning: 'text-xs text-warning',
};

/** Один договор в окне подтверждения: заголовок варианта (если есть) и строки с пояснениями. */
export const ContractConfirmSection = ({ section }: ContractConfirmSectionProps) => (
    <section className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 p-3">
        {section.title ? <h3 className="text-sm font-semibold text-foreground">{section.title}</h3> : null}
        {section.lines.map(line => (
            <p key={line.text} className={TONE_CLASS[line.tone]}>
                {line.text}
            </p>
        ))}
    </section>
);
