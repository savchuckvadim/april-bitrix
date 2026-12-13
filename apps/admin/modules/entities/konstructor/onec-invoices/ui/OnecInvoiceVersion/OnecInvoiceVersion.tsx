'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import { ONEC_INVOICES_TEXT as TEXT } from '../../consts/onec-invoices.consts';

export interface OnecInvoiceVersionProps {
    /** Версия под номером, уже подписанная: «v2». */
    label: string;
    /** У номера есть версия новее. */
    superseded: boolean;
}

/** Версия счёта под номером и отметка «заменена», если есть версия новее. */
export const OnecInvoiceVersion = ({ label, superseded }: OnecInvoiceVersionProps) => (
    <span className="inline-flex items-center gap-1.5">
        {label}
        {superseded && (
            <ToneBadge tone="muted" variant="outline" size="sm" title={TEXT.supersededHint}>
                {TEXT.superseded}
            </ToneBadge>
        )}
    </span>
);
