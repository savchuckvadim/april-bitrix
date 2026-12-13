'use client';

import { SelectField } from '@workspace/april-ui/fields';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { ONEC_PAYMENTS_ANY, ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import { ONEC_PAYMENT_STATE_OPTIONS } from '../../lib/onec-payment-labels';
import type { OnecPaymentsFilter as Filter } from '../../model';

export interface OnecPaymentsFilterProps {
    filter: Filter;
    onChange: (filter: Filter) => void;
    onReset: () => void;
    canReset: boolean;
}

/** Фильтры списка оплат — те, что принимает ручка: состояние и дата приёма «с». */
export const OnecPaymentsFilter = ({ filter, onChange, onReset, canReset }: OnecPaymentsFilterProps) => {
    const set = (patch: Partial<Filter>) => onChange({ ...filter, ...patch });

    return (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border p-3">
            <SelectField
                id="onec-payments-state"
                label={TEXT.filterState}
                className="w-56"
                options={ONEC_PAYMENT_STATE_OPTIONS}
                value={filter.state ?? ONEC_PAYMENTS_ANY}
                onChange={value => set({ state: value === ONEC_PAYMENTS_ANY ? undefined : value })}
            />
            <div className="flex w-48 flex-col gap-1.5">
                <Label htmlFor="onec-payments-from">{TEXT.filterFrom}</Label>
                <Input
                    id="onec-payments-from"
                    type="date"
                    value={filter.from ?? ''}
                    onChange={event => set({ from: event.target.value || undefined })}
                />
            </div>
            <Button type="button" variant="ghost" onClick={onReset} disabled={!canReset}>
                {TEXT.resetFilter}
            </Button>
        </div>
    );
};
