'use client';

import { SelectField } from '@workspace/april-ui/fields';
import type { ContactTraitField } from '../model';
import { shortFieldName } from '../lib/contact-trait-view.util';
import {
    selectValueToTrait,
    traitSelectOptions,
    traitToSelectValue,
} from '../lib/contact-view.util';

export interface ContactTraitSelectProps {
    field: ContactTraitField;
    value: string | undefined;
    disabled?: boolean;
    onChange: (optionCode: string) => void;
}

/** Выбор значения признака в форме: подпись над селектом, «Не задано» очищает. */
export const ContactTraitSelect = ({ field, value, disabled, onChange }: ContactTraitSelectProps) => (
    <SelectField
        id={`trait-${field.code}`}
        label={shortFieldName(field.name)}
        options={traitSelectOptions(field)}
        value={traitToSelectValue(value)}
        disabled={disabled}
        onChange={next => onChange(selectValueToTrait(next))}
    />
);
