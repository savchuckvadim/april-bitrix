'use client';

import { FC } from 'react';
import { ALabel } from '@workspace/april-ui';
import { Input } from '@workspace/ui/components/input';
import { toDateInputValue } from '@/modules/shared/lib/crm-date';
import { itemLabel } from '../../lib/check-presentation.format';
import type {
    CheckPresentationItem,
    CheckPresentationValue,
} from '../../type/check-presentation-type';

interface ReportDateFieldProps {
    item: CheckPresentationItem;
    value: CheckPresentationValue | undefined;
    onChange: (value: CheckPresentationValue) => void;
}

/** Плановая дата покупки — пункт формы с обычным выбором даты. */
export const ReportDateField: FC<ReportDateFieldProps> = ({
    item,
    value,
    onChange,
}) => (
    <div>
        <ALabel htmlId={`report-${item.id}`} label={itemLabel(item)} />
        <Input
            id={`report-${item.id}`}
            type="date"
            // Ответ мог приехать из портала в его формате (ручная правка того
            // же поля мимо формы) — контрол принимает только `YYYY-MM-DD`.
            value={toDateInputValue(value)}
            onChange={e => onChange(e.target.value)}
        />
    </div>
);
