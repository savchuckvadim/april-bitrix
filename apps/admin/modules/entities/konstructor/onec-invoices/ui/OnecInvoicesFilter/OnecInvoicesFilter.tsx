'use client';

import { BlurCommitInput, SelectField } from '@workspace/april-ui/fields';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { ONEC_INVOICES_ANY, ONEC_INVOICES_TEXT as TEXT } from '../../consts/onec-invoices.consts';
import { ONEC_CLIENT_TYPE_OPTIONS, ONEC_INVOICE_STATUS_OPTIONS } from '../../lib/onec-invoice-labels';
import type { OnecInvoicesFilter as Filter } from '../../model';

export interface OnecInvoicesFilterProps {
    filter: Filter;
    onChange: (filter: Filter) => void;
    onReset: () => void;
    canReset: boolean;
}

/**
 * Фильтры журнала — ровно те, что принимает ручка «по сделкам». Текстовые
 * поля уходят в запрос по Enter или уходу из поля, даты и селекты — сразу.
 */
export const OnecInvoicesFilter = ({ filter, onChange, onReset, canReset }: OnecInvoicesFilterProps) => {
    const set = (patch: Partial<Filter>) => onChange({ ...filter, ...patch });

    return (
        <div className="grid gap-3 rounded-xl border p-3 md:grid-cols-2 xl:grid-cols-4">
            <SelectField
                id="onec-invoices-status"
                label={TEXT.filterStatus}
                options={ONEC_INVOICE_STATUS_OPTIONS}
                value={filter.status ?? ONEC_INVOICES_ANY}
                onChange={value => set({ status: value === ONEC_INVOICES_ANY ? undefined : value })}
            />
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="onec-invoices-number">{TEXT.filterNumber}</Label>
                <BlurCommitInput
                    id="onec-invoices-number"
                    value={filter.number ?? ''}
                    placeholder={TEXT.filterNumberPlaceholder}
                    onCommit={number => set({ number })}
                />
            </div>
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="onec-invoices-inn">{TEXT.filterInn}</Label>
                <BlurCommitInput
                    id="onec-invoices-inn"
                    value={filter.inn ?? ''}
                    inputMode="numeric"
                    placeholder={TEXT.filterInnPlaceholder}
                    onCommit={inn => set({ inn })}
                />
            </div>
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="onec-invoices-deal">{TEXT.filterDeal}</Label>
                <BlurCommitInput
                    id="onec-invoices-deal"
                    value={filter.dealId ?? ''}
                    inputMode="numeric"
                    placeholder={TEXT.filterDealPlaceholder}
                    onCommit={dealId => set({ dealId })}
                />
            </div>
            <SelectField
                id="onec-invoices-client-type"
                label={TEXT.filterClientType}
                options={ONEC_CLIENT_TYPE_OPTIONS}
                value={filter.clientType ?? ONEC_INVOICES_ANY}
                onChange={value => set({ clientType: value === ONEC_INVOICES_ANY ? undefined : value })}
            />
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="onec-invoices-from">{TEXT.filterFrom}</Label>
                <Input
                    id="onec-invoices-from"
                    type="date"
                    value={filter.from ?? ''}
                    onChange={event => set({ from: event.target.value || undefined })}
                />
            </div>
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="onec-invoices-to">{TEXT.filterTo}</Label>
                <Input
                    id="onec-invoices-to"
                    type="date"
                    value={filter.to ?? ''}
                    onChange={event => set({ to: event.target.value || undefined })}
                />
            </div>
            <div className="flex items-end">
                <Button type="button" variant="ghost" onClick={onReset} disabled={!canReset}>
                    {TEXT.resetFilter}
                </Button>
            </div>
        </div>
    );
};
