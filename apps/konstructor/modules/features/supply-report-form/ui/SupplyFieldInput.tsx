'use client';

import { Input } from '@workspace/ui/components/input';
import { Textarea } from '@workspace/ui/components/textarea';
import {
    selectValueOf,
    supplyFieldPlaceholder,
    textValueOf,
    type SupplyFormItem,
} from '@/modules/entities/supply-report-document';
import { SupplyFieldLabel } from './SupplyFieldLabel';
import { SupplySelectField } from './SupplySelectField';

export interface SupplyFieldInputProps {
    item: SupplyFormItem;
    /** Значение сейчас пишется в сделку */
    saving?: boolean;
    onText: (value: string) => void;
    /** Уход с текстового поля: значение пишется в сделку */
    onBlur?: () => void;
    onSelect: (optionCode: string) => void;
}

/** Поле формы отчёта по типу: select / date / string / text; файл рисует SupplyFileField. */
export const SupplyFieldInput = ({ item, saving, onText, onBlur, onSelect }: SupplyFieldInputProps) => {
    const id = `supply-${item.code}`;

    if (item.type === 'select') {
        return (
            <SupplySelectField
                id={id}
                label={item.name}
                required={item.isRequired}
                saving={saving}
                disabled={item.isDisable}
                value={selectValueOf(item)?.code ?? ''}
                options={item.items ?? []}
                onSelect={onSelect}
            />
        );
    }

    const label = (
        <SupplyFieldLabel htmlFor={id} required={item.isRequired} saving={saving}>
            {item.name}
        </SupplyFieldLabel>
    );

    if (item.type === 'text') {
        return (
            <div className="flex flex-col gap-1 sm:col-span-2">
                {label}
                <Textarea
                    id={id}
                    value={textValueOf(item)}
                    disabled={item.isDisable}
                    rows={3}
                    onChange={event => onText(event.target.value)}
                    onBlur={onBlur}
                />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-1">
            {label}
            <Input
                id={id}
                type={item.type === 'date' ? 'date' : 'text'}
                value={textValueOf(item)}
                placeholder={supplyFieldPlaceholder(item.code)}
                disabled={item.isDisable}
                onChange={event => onText(event.target.value)}
                onBlur={onBlur}
            />
        </div>
    );
};
