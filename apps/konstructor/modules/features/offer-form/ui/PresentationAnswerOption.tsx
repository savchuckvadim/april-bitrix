'use client';

import { RadioGroupItem } from '@workspace/ui/components/radio-group';
import { cn } from '@workspace/ui/lib/utils';
import { VISIBLE_CONTROL_CLASS } from '@/modules/shared/ui/PlainDialog/control-class.const';

export interface PresentationAnswerOptionProps {
    value: string;
    title: string;
    selected: boolean;
}

/** Ответ на вопрос о презентации: плитка целиком нажимается, выбранная выделена. */
export const PresentationAnswerOption = ({ value, title, selected }: PresentationAnswerOptionProps) => (
    <label
        className={cn(
            'flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm',
            selected && 'border-primary bg-primary/5 font-medium',
        )}
    >
        <RadioGroupItem value={value} className={VISIBLE_CONTROL_CLASS} />
        {title}
    </label>
);
