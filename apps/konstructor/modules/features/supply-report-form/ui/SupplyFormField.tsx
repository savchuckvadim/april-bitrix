'use client';

import type { SupplyFormItem } from '@/modules/entities/supply-report-document';
import { useSupplyField } from '../hooks/use-supply-field';
import { SupplyFieldInput } from './SupplyFieldInput';
import { SupplyFileField } from './SupplyFileField';

export interface SupplyFormFieldProps {
    item: SupplyFormItem;
}

/** Поле формы отчёта, подключённое к состоянию: значение, вариант select, файл, запись в сделку. */
export const SupplyFormField = ({ item }: SupplyFormFieldProps) => {
    const field = useSupplyField(item);

    if (item.type === 'file') return <SupplyFileField item={item} saving={field.saving} />;

    return (
        <SupplyFieldInput
            item={item}
            saving={field.saving}
            onText={field.setText}
            onBlur={field.save}
            onSelect={field.setSelect}
        />
    );
};
