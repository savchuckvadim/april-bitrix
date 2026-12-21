'use client';

import { Checkbox } from '@workspace/ui/components/checkbox';
import { useInvoiceIssueContext } from '../model/invoice-issue-context';

/** Какие наборы выставить: основной и наборы для сравнения отметками (пустые недоступны). */
export const InvoiceIssueSetPicker = () => {
    const { sets } = useInvoiceIssueContext();

    return (
        <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-xs text-muted-foreground">Выставить по наборам</legend>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={sets.includeGeneral} onCheckedChange={sets.toggleGeneral} />
                {sets.generalTitle}
            </label>
            {sets.items.map(item => (
                <label
                    key={item.id}
                    className="flex cursor-pointer items-center gap-2 text-sm aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                    aria-disabled={item.disabled}
                >
                    <Checkbox
                        checked={item.checked}
                        disabled={item.disabled}
                        onCheckedChange={() => sets.toggleAlternative(item.id)}
                    />
                    {item.title}
                    {item.disabled ? <span className="text-xs text-muted-foreground">(пустой)</span> : null}
                </label>
            ))}
        </fieldset>
    );
};
