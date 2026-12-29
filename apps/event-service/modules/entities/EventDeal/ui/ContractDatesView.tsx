import type { FC, Ref } from 'react';
import { Pencil } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import { formatRuDate } from '../lib/contract-months.util';
import { ContractMonths } from './ContractMonths';

interface ContractDatesViewProps {
    contractStart: string;
    contractEnd: string;
    editButtonRef: Ref<HTMLButtonElement>;
    onEdit: () => void;
}

const showDate = (date: string): string => (date ? formatRuDate(date) : '—');

/** Даты договора и срок. Правку открывает нажатие на сами даты. */
export const ContractDatesView: FC<ContractDatesViewProps> = ({
    contractStart,
    contractEnd,
    editButtonRef,
    onEdit,
}) => (
    <>
        <button
            ref={editButtonRef}
            type="button"
            onClick={onEdit}
            className="group inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1 py-0.5 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
            <span className="sr-only">Изменить даты договора: </span>
            <span
                className={cn(
                    'whitespace-nowrap',
                    (!contractStart || !contractEnd) &&
                        'font-semibold text-destructive',
                )}
            >
                {showDate(contractStart)} — {showDate(contractEnd)}
            </span>
            <Pencil
                aria-hidden
                className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground"
            />
        </button>
        <ContractMonths
            contractStart={contractStart}
            contractEnd={contractEnd}
        />
    </>
);
