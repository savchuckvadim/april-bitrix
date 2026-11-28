'use client';

import { Plus } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Label } from '@workspace/ui/components/label';
import type { ContactMultiValue } from '../model';
import {
    appendBlankValue,
    removeValueAt,
    replaceValueAt,
    type MultiValueKind,
} from '../lib/multi-value.util';
import { MultiValueRow } from './MultiValueRow';

export interface MultiValueInputProps {
    /** Префикс id полей ввода: к первому привязана подпись. */
    id: string;
    kind: MultiValueKind;
    label: string;
    values: ContactMultiValue[];
    onChange: (values: ContactMultiValue[]) => void;
    /** Текст ошибки под полем. */
    error?: string | null;
    /** Подсвечивать некорректные значения в строках. */
    showErrors?: boolean;
    disabled?: boolean;
}

const PLACEHOLDER: Record<MultiValueKind, string> = {
    phone: '+7 900 000-00-00',
    email: 'name@company.ru',
};

const ADD_LABEL: Record<MultiValueKind, string> = {
    phone: 'Добавить телефон',
    email: 'Добавить почту',
};

/**
 * Ввод нескольких телефонов или почт: у каждой записи свой подтип и кнопка
 * удаления, внизу «Добавить». Записи хранят id Битрикса, поэтому правка и
 * удаление в сохранении идут по id, поэтому дубли не копятся.
 */
export const MultiValueInput = ({
    id,
    kind,
    label,
    values,
    onChange,
    error,
    showErrors,
    disabled,
}: MultiValueInputProps) => (
    <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-0`}>{label}</Label>
        {values.map((value, index) => (
            <MultiValueRow
                key={value.id ?? `new-${index}`}
                inputId={`${id}-${index}`}
                kind={kind}
                value={value}
                showErrors={showErrors}
                disabled={disabled}
                placeholder={PLACEHOLDER[kind]}
                onChange={next => onChange(replaceValueAt(values, index, next))}
                onRemove={() => onChange(removeValueAt(values, index))}
            />
        ))}
        <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-fit"
            disabled={disabled}
            onClick={() => onChange(appendBlankValue(values))}
        >
            <Plus aria-hidden />
            {ADD_LABEL[kind]}
        </Button>
        {error ? (
            <p role="alert" className="text-xs text-destructive">
                {error}
            </p>
        ) : null}
    </div>
);
