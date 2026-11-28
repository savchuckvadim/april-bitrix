'use client';

import { MicroSelect } from '@workspace/april-ui/fields';
import type { ContactTraitField } from '../model';
import { shortFieldName } from '../lib/contact-trait-view.util';
import {
    selectValueToTrait,
    traitSelectOptions,
    traitToSelectValue,
} from '../lib/contact-view.util';

export interface ContactTraitCellProps {
    field: ContactTraitField;
    /** Код выбранного значения; пусто, если не задано. */
    value: string | undefined;
    onChange: (optionCode: string) => void;
}

/** Ячейка таблицы: выбор значения признака. */
export const ContactTraitCell = ({ field, value, onChange }: ContactTraitCellProps) => (
    <MicroSelect
        value={traitToSelectValue(value)}
        options={traitSelectOptions(field)}
        ariaLabel={shortFieldName(field.name)}
        onChange={next => onChange(selectValueToTrait(next))}
    />
);
