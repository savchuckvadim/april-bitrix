'use client';

import { X } from 'lucide-react';
import { MicroSelect } from '@workspace/april-ui/fields';
import { Button } from '@workspace/ui/components/button';
import { Input } from '@workspace/ui/components/input';
import type { ContactMultiValue } from '../model';
import { isValidEmail, isValidPhone } from '../lib/contact-validate.util';
import {
    EMAIL_TYPE_OPTIONS,
    PHONE_TYPE_OPTIONS,
    type MultiValueKind,
} from '../lib/multi-value.util';

export interface MultiValueRowProps {
    /** id поля ввода: к первому привязана подпись. */
    inputId?: string;
    kind: MultiValueKind;
    value: ContactMultiValue;
    /** Подсвечивать некорректное значение (после первой попытки сохранить). */
    showErrors?: boolean;
    disabled?: boolean;
    placeholder?: string;
    onChange: (value: ContactMultiValue) => void;
    onRemove: () => void;
}

const isFilledInvalid = (kind: MultiValueKind, value: string): boolean => {
    const trimmed = value.trim();
    if (!trimmed) return false;
    return kind === 'phone' ? !isValidPhone(trimmed) : !isValidEmail(trimmed);
};

/** Одна запись телефона или почты: значение, подтип, удаление. */
export const MultiValueRow = ({
    inputId,
    kind,
    value,
    showErrors,
    disabled,
    placeholder,
    onChange,
    onRemove,
}: MultiValueRowProps) => (
    <div className="flex items-center gap-2">
        <Input
            id={inputId}
            type={kind === 'phone' ? 'tel' : 'email'}
            value={value.value}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={(showErrors && isFilledInvalid(kind, value.value)) || undefined}
            onChange={event => onChange({ ...value, value: event.target.value })}
        />
        <MicroSelect
            value={value.type || undefined}
            options={kind === 'phone' ? PHONE_TYPE_OPTIONS : EMAIL_TYPE_OPTIONS}
            ariaLabel={kind === 'phone' ? 'Тип телефона' : 'Тип почты'}
            disabled={disabled}
            className="h-9 max-w-32 shrink-0 text-xs"
            onChange={type => onChange({ ...value, type })}
        />
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            aria-label={kind === 'phone' ? 'Убрать телефон' : 'Убрать почту'}
            disabled={disabled}
            onClick={onRemove}
        >
            <X aria-hidden />
        </Button>
    </div>
);
