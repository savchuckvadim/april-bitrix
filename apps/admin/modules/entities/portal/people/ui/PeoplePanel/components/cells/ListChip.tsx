import { cn } from '@workspace/ui/lib/utils';
import type { PeopleList } from '../../../../model';

interface ListChipProps {
    list: PeopleList;
    isListed: boolean;
    disabled: boolean;
    onToggle: () => void;
}

/** Чип списка: залит — человек в списке; что это за список — в подсказке. */
export const ListChip = ({
    list,
    isListed,
    disabled,
    onToggle,
}: ListChipProps) => (
    <button
        type="button"
        aria-pressed={isListed}
        title={list.description}
        disabled={disabled}
        onClick={onToggle}
        className={cn(
            'inline-flex h-5 cursor-pointer items-center rounded-full border px-2 text-[0.6875rem] whitespace-nowrap transition',
            'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            'disabled:pointer-events-none disabled:opacity-50',
            isListed
                ? 'border-transparent bg-primary font-medium text-primary-foreground'
                : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
    >
        {list.title}
    </button>
);
