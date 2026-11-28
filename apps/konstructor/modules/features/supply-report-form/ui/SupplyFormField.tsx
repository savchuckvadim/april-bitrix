'use client';

import type { SupplyFormItem } from '@/modules/entities/supply-report-document';
import { useSupplyField } from '../hooks/use-supply-field';
import { SupplyFieldInput } from './SupplyFieldInput';

export interface SupplyFormFieldProps {
    item: SupplyFormItem;
}

/** Поле формы отчёта, подключённое к состоянию: значение, вариант select, файл. */
export const SupplyFormField = ({ item }: SupplyFormFieldProps) => {
    const field = useSupplyField(item);

    return (
        <SupplyFieldInput
            item={item}
            file={field.file}
            onText={field.setText}
            onSelect={field.setSelect}
            onFile={field.pickFile}
        />
    );
};
