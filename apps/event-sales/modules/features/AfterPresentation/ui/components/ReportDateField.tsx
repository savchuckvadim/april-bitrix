'use client';

import { FC } from 'react';
import { Input } from '@workspace/ui/components/input';
import { toDateInputValue } from '@/modules/shared/lib/crm-date';
import { itemLabel } from '../../lib/check-presentation.format';
import type {
    CheckPresentationItem,
    CheckPresentationValue,
} from '../../type/check-presentation-type';
import { ReportFieldRow } from './ReportFieldRow';

interface ReportDateFieldProps {
    item: CheckPresentationItem;
    /** id поля — уникальный для экземпляра формы. */
    fieldId: string;
    value: CheckPresentationValue | undefined;
    onChange: (value: CheckPresentationValue) => void;
}

/** Плановая дата покупки — пункт формы с обычным выбором даты. */
export const ReportDateField: FC<ReportDateFieldProps> = ({
    item,
    fieldId,
    value,
    onChange,
}) => (
    <ReportFieldRow label={itemLabel(item)} htmlFor={fieldId}>
        <Input
            id={fieldId}
            type="date"
            className="w-44 max-w-full"
            // Ответ мог приехать из портала в его формате (ручная правка того
            // же поля мимо формы) — контрол принимает только `YYYY-MM-DD`.
            value={toDateInputValue(value)}
            onChange={e => onChange(e.target.value)}
        />
    </ReportFieldRow>
);
