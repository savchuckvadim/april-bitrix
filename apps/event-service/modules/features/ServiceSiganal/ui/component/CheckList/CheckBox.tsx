import { FC } from 'react';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { cn } from '@workspace/ui/lib/utils';
import { isDone } from '../../../lib/check-list';
import type { EV_SS_BXCHECKBOX } from '../../../type/event-ss-type';

interface CheckBoxProps {
    checkbox: EV_SS_BXCHECKBOX;
    onCheck: (checkboxId: string, isDone: boolean) => void;
}

/** Пункт чек-листа: отметить можно и по тексту. */
const CheckBox: FC<CheckBoxProps> = ({ checkbox, onCheck }) => {
    const isComplete = isDone(checkbox);
    const id = `signal-checkbox-${checkbox.ID}`;

    return (
        <label
            htmlFor={id}
            className="flex cursor-pointer items-start gap-2 py-1 text-sm"
        >
            <Checkbox
                id={id}
                checked={isComplete}
                onCheckedChange={value => onCheck(checkbox.ID, Boolean(value))}
                className="mt-0.5"
            />
            <span
                className={cn(
                    'min-w-0 break-words',
                    isComplete && 'text-muted-foreground line-through',
                )}
            >
                {checkbox.TITLE}
            </span>
        </label>
    );
};

export default CheckBox;
